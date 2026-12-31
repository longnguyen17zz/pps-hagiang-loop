import { documentRule } from '../partner/document-rule.ts';
import type { ResourceRule } from './access.ts';

/** Thêm API cho loại dữ liệu mới thì viết luật ở module của nó rồi thêm vào đây. Thiếu luật thì `@RequirePermission` báo lỗi kiểu. */
export const RESOURCE_RULES = { document: documentRule } satisfies Record<string, ResourceRule>;

type Resource = keyof typeof RESOURCE_RULES;
/** Mã trong bảng `permission`. */
export type PermissionCode = `${Resource}.${'view' | 'create' | 'update' | 'approve' | 'hide'}`;

export const resourceOf = (permission: PermissionCode) => permission.split('.')[0] as Resource;
