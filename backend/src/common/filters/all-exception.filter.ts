import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * 兜底异常过滤器 — 捕获非 HttpException 的错误（如 passport-github2 抛出的普通 Error）
 */
@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const rawMsg: string | string[] =
        typeof raw === 'string'
          ? raw
          : (raw as unknown as { message: string | string[] }).message;
      const message = Array.isArray(rawMsg) ? rawMsg[0] : rawMsg;

      return response.status(status).json({
        code: status,
        data: null,
        message,
      });
    }

    // 非 HttpException — passport / 网络层等抛出的原始错误
    const message =
      exception instanceof Error ? exception.message : String(exception);
    console.error(
      '[AllExceptionFilter] 非 HttpException 错误:',
      message,
      exception,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      code: HttpStatus.INTERNAL_SERVER_ERROR,
      data: null,
      message:
        process.env.NODE_ENV === 'production' ? '服务器内部错误' : message,
    });
  }
}
