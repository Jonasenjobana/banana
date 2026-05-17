import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const raw = exception.getResponse();
    const rawMsg: string | string[] =
      typeof raw === 'string'
        ? raw
        : (raw as unknown as { message: string | string[] }).message;
    const message = Array.isArray(rawMsg) ? rawMsg[0] : rawMsg;

    response.status(status).json({
      code: status,
      data: null,
      message,
    });
  }
}
