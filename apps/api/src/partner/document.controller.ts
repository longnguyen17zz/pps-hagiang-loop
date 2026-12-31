import { Controller, Injectable } from '@nestjs/common';
import { api, type InputOf, type ResponseOf } from '@rider-trip/contracts';
import { Access } from '../access/access.ts';
import { CurrentAccess, RequirePermission } from '../access/access.guard.ts';
import { Cipher } from '../crypto.ts';
import { Input, Route } from '../endpoint.ts';

/** Nơi lưu, trộn vào chữ ký mã hóa. Ghi và đọc phải dùng chung hàm này. */
export const documentNumberPlace = (documentId: string) => `partner_document.number_encrypted/${documentId}`;

@Injectable()
export class DocumentService {
  constructor(private readonly cipher: Cipher) {}

  /** TC-20: không có lý do thì không mở được, mở được thì có dòng access_log. */
  open(access: Access, { params: { documentId }, body: { reason } }: InputOf<typeof api.openPartnerDocument>) {
    return access.withRecord(documentId, reason, async (trx, { partnerId }): Promise<ResponseOf<typeof api.openPartnerDocument>> => {
      const row = await trx.selectFrom('partner_document')
        .select(['type', 'number_encrypted', 'expires_at', 'result', 'checked_at'])
        .where('id', '=', documentId).executeTakeFirstOrThrow();
      return {
        id: documentId,
        partnerId,
        type: row.type as ResponseOf<typeof api.openPartnerDocument>['type'],
        number: row.number_encrypted && this.cipher.decryptText(row.number_encrypted, documentNumberPlace(documentId)),
        expiresAt: row.expires_at,
        result: row.result as ResponseOf<typeof api.openPartnerDocument>['result'],
        checkedAt: row.checked_at?.toISOString() ?? null,
      };
    });
  }
}

@Controller()
export class DocumentController {
  constructor(private readonly documents: DocumentService) {}

  @Route(api.openPartnerDocument)
  @RequirePermission('document.view')
  open(@CurrentAccess() access: Access, @Input() input: InputOf<typeof api.openPartnerDocument>) {
    return this.documents.open(access, input);
  }
}
