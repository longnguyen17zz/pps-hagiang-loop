import { Controller, Injectable } from '@nestjs/common';
import { api, type InputOf, type ResponseOf } from '@rider-trip/contracts';
import { sql } from 'kysely';
import * as z from 'zod';
import { Public } from '../access/access.guard.ts';
import { Database } from '../database.ts';
import { Input, Route } from '../endpoint.ts';
import { ApiException } from '../errors.ts';
import { decodeCursor, encodeCursor } from '../cursor.ts';

type Place = ResponseOf<typeof api.listPlaces>['items'][number];

/** Vị trí của dòng cuối trang trước, theo đúng thứ tự sắp xếp. */
const position = z.tuple([z.int().min(0).max(2), z.uuid()]);

@Injectable()
export class PlaceService {
  constructor(private readonly db: Database) {}

  async list(
    { params: { provinceCode }, query: { language, limit, cursor } }: InputOf<typeof api.listPlaces>,
  ): Promise<ResponseOf<typeof api.listPlaces>> {
    const after = cursor === undefined ? undefined : decodeCursor(cursor, position);
    const province = await this.db.selectFrom('province').select('id').where('code', '=', provinceCode).executeTakeFirst();
    if (!province) throw new ApiException('NOT_FOUND');

    const rank = sql<number>`array_position(ARRAY['must', 'worth', 'if_time'], place.priority) - 1`;
    const rows = await this.db.selectFrom('place')
      .leftJoin('place_text as wanted', (join) => join.onRef('wanted.place_id', '=', 'place.id').on('wanted.language', '=', language))
      .leftJoin('place_text as en', (join) => join.onRef('en.place_id', '=', 'place.id').on('en.language', '=', 'en'))
      .leftJoin('place_text as vi', (join) => join.onRef('vi.place_id', '=', 'place.id').on('vi.language', '=', 'vi'))
      .leftJoinLateral((eb) => eb.selectFrom('media_link')
        .innerJoin('media', 'media.id', 'media_link.media_id')
        // Nối bắt buộc: ảnh không có dòng media_credit thì cũng coi là chưa rõ quyền.
        .innerJoin('media_credit', 'media_credit.media_id', 'media.id')
        .select(['media.id as mediaId', 'media_credit.creator'])
        .whereRef('media_link.place_id', '=', 'place.id')
        .where('media.kind', '=', 'image')
        .where('media.sensitivity', '=', 'public')
        .where('media_credit.basis', '<>', 'unknown')
        .orderBy('media_link.sort').orderBy('media_link.id')
        .limit(1).as('photo'), (join) => join.onTrue())
      .select(({ fn }) => [
        'place.id', 'place.kind', 'place.priority', 'place.stay_minutes', 'photo.mediaId', 'photo.creator',
        // Tên gốc vốn là tiếng Việt nên khách xem tiếng Việt không phải đọc tên tiếng Anh.
        (language === 'vi' ? fn.coalesce('wanted.name', 'place.name') : fn.coalesce('wanted.name', 'en.name', 'vi.name', 'place.name')).as('name'),
        fn.coalesce('wanted.description', 'en.description', 'vi.description').as('description'),
        rank.as('rank'),
        sql<number>`ST_Y(place.location::geometry)`.as('lat'),
        sql<number>`ST_X(place.location::geometry)`.as('lng'),
      ])
      .where('place.province_id', '=', province.id)
      .where('place.is_active', '=', true)
      .$if(after !== undefined, (query) => query.where(sql<boolean>`(${rank}, place.id) > (${after?.[0]}, ${after?.[1]}::uuid)`))
      .orderBy(rank).orderBy('place.id')
      .limit(limit + 1) // Lấy dư một dòng để biết còn trang sau không.
      .execute();

    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        kind: row.kind as Place['kind'],
        priority: row.priority as Place['priority'],
        stayMinutes: row.stay_minutes,
        location: { lat: row.lat, lng: row.lng },
        photo: row.mediaId && row.creator ? { mediaId: row.mediaId, creator: row.creator } : null,
      })),
      nextCursor: rows.length > limit && last ? encodeCursor([last.rank, last.id]) : null,
    };
  }
}

@Controller()
export class PlaceController {
  constructor(private readonly places: PlaceService) {}

  @Route(api.listPlaces)
  @Public()
  list(@Input() input: InputOf<typeof api.listPlaces>) {
    return this.places.list(input);
  }
}
