import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { traceStorage } from '../middleware/trace.middleware';

export interface Response<T> {
  traceId: string;
  success: boolean;
  data: T;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T> | any> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T> | any> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest();
    const path = request.url;

    if (path.includes('/health') || path.includes('/api/evaluation') || path.includes('/api-docs')) {
      return next.handle();
    }

    const store = traceStorage.getStore();
    const traceId = store?.traceId || request['traceId'] || 'system';

    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && 'success' in data && 'traceId' in data) {
          return data;
        }
        return {
          traceId,
          success: true,
          data: data !== undefined ? data : {},
        };
      }),
    );
  }
}
