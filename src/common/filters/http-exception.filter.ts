import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Response, Request } from 'express';
import { traceStorage } from '../middleware/trace.middleware';
import { StructuredLogger } from '../logger/structured-logger.service';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new StructuredLogger();

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    
    const store = traceStorage.getStore();
    const traceId = store?.traceId || (request as any).traceId || 'system';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message: any = 'An unexpected error occurred';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const resContent: any = exception.getResponse();
      
      message = typeof resContent === 'object' && resContent !== null && 'message' in resContent
        ? resContent.message
        : exception.message;

      if (status === HttpStatus.BAD_REQUEST) {
        code = 'BAD_REQUEST';
        if (typeof message === 'object' && Array.isArray(message)) {
          code = 'VALIDATION_ERROR';
          message = message.join(', ');
        } else if (typeof message === 'string' && message.includes('must be')) {
          code = 'VALIDATION_ERROR';
        }
      } else if (status === HttpStatus.UNAUTHORIZED) {
        code = 'UNAUTHORIZED';
      } else if (status === HttpStatus.FORBIDDEN) {
        code = 'FORBIDDEN';
      } else if (status === HttpStatus.NOT_FOUND) {
        code = 'NOT_FOUND';
      } else if (status === HttpStatus.CONFLICT) {
        code = 'CONFLICT';
      } else if (status === HttpStatus.UNPROCESSABLE_ENTITY) {
        code = 'UNPROCESSABLE_ENTITY';
      }
    } else {
      this.logger.error(
        `Unhandled Exception: ${exception.message || exception}`,
        exception.stack,
        'HttpExceptionFilter'
      );
      message = exception.message || message;
    }

    this.logger.warn(
      `Request failed: ${request.method} ${request.url} - Status: ${status} - Error: ${message}`,
      'HttpExceptionFilter'
    );

    response.status(status).json({
      traceId,
      success: false,
      error: {
        code,
        message,
      },
    });
  }
}
