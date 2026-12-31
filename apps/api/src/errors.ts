import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { ERROR_STATUS, type ErrorBody, type ErrorCode } from '@rider-trip/contracts';
import type { Response } from 'express';
import type * as z from 'zod';
import { AppLogger } from './logger.ts';
import { requestContext } from './request-context.ts';

/** Cho người lập trình đọc. Chữ hiện cho người dùng do web, app dịch theo mã. */
const MESSAGES: Record<ErrorCode, string> = {
  INVALID_INPUT: 'Dữ liệu gửi lên không đúng.',
  REASON_REQUIRED: 'Phải chọn một lý do hợp lệ trước khi mở.',
  UNAUTHENTICATED: 'Cần đăng nhập.',
  FORBIDDEN: 'Không có quyền làm việc này.',
  STAFF_CONFLICT: 'Không được xử lý hồ sơ của chính mình hoặc của người nhà.',
  NOT_FOUND: 'Không tìm thấy.',
  BODY_TOO_LARGE: 'Dữ liệu gửi lên quá lớn.',
  RATE_LIMITED: 'Gọi quá nhiều lần, thử lại sau một phút.',
  INTERNAL: 'Lỗi máy chủ.',
  DATA_UNREADABLE: 'Dữ liệu mã hóa không đọc được.',
  UNAVAILABLE: 'Máy chủ tạm thời không phục vụ được, thử lại sau.',
};

/** Lỗi có chủ đích. `cause` chỉ vào nhật ký máy chủ, không trả ra ngoài. */
export class ApiException extends Error {
  readonly code: ErrorCode;
  readonly fields: ErrorBody['error']['fields'];

  constructor(code: ErrorCode, options: { cause?: unknown; fields?: ErrorBody['error']['fields'] } = {}) {
    super(MESSAGES[code], options);
    this.name = 'ApiException';
    this.code = code;
    this.fields = options.fields;
  }
}

export function invalidInput({ issues }: z.ZodError): ApiException {
  return new ApiException('INVALID_INPUT', { fields: issues.map(({ path, code }) => ({ path: path.join('.'), rule: code })) });
}

// 08: đứt kết nối. 53: hết tài nguyên. 57: quá giờ hoặc đang tắt. 40001, 40P01: hai giao dịch đụng nhau, bên này đã bị hủy sạch. Còn lại là mã của Node khi không tới được máy chủ.
const UNAVAILABLE_CODE = /^(08|53|57)|^(40001|40P01|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EPIPE|EHOSTUNREACH|ENOTFOUND)$/;
/** Chữ có ký tự NUL, PostgreSQL không lưu được. */
const BAD_TEXT_CODE = '22021';
const UNAVAILABLE_MESSAGE = /^(Query read timeout|timeout exceeded when trying to connect|Connection terminated|Client was closed|Client has encountered a connection error)/;

/**
 * Nơi duy nhất đổi mọi lỗi thành mã lỗi của hợp đồng. Lỗi ràng buộc của PostgreSQL (trùng lịch → SLOT_TAKEN)
 * thêm vào đây khi có API đầu tiên cần tới.
 */
export function toApiException(error: unknown): ApiException {
  if (error instanceof ApiException) return error;
  // Lỗi do NestJS, Express ném ra trước khi vào code của mình: sai đường dẫn, body quá lớn, JSON hỏng.
  if (error instanceof HttpException && error.getStatus() < 500) {
    const status = error.getStatus();
    return new ApiException(status === 404 ? 'NOT_FOUND' : status === 413 ? 'BODY_TOO_LARGE' : 'INVALID_INPUT');
  }
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    if (code === BAD_TEXT_CODE) return new ApiException('INVALID_INPUT', { cause: error });
    if ((typeof code === 'string' && UNAVAILABLE_CODE.test(code)) || UNAVAILABLE_MESSAGE.test(error.message)) {
      return new ApiException('UNAVAILABLE', { cause: error });
    }
  }
  return new ApiException('INTERNAL', { cause: error });
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLogger) {}

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const failure = toApiException(error);
    const status = ERROR_STATUS[failure.code];
    if (status >= 500) this.logger.error('Yêu cầu bị lỗi', { answer: failure.code, error: failure.cause ?? failure });
    if (response.headersSent) return void response.destroy();
    const body: ErrorBody = {
      error: {
        code: failure.code,
        message: failure.message,
        requestId: requestContext.getStore()?.requestId ?? '',
        ...(failure.fields && { fields: failure.fields }),
      },
    };
    response.status(status).json(body);
  }
}
