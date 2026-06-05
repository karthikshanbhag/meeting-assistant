import { Injectable, LoggerService } from '@nestjs/common';
import { traceStorage } from '../middleware/trace.middleware';

@Injectable()
export class StructuredLogger implements LoggerService {
  private formatMessage(level: string, message: any, context?: string, traceId?: string) {
    const store = traceStorage.getStore();
    const currentTraceId = traceId || store?.traceId || 'system';

    return JSON.stringify({
      timestamp: new Date().toISOString(),
      traceId: currentTraceId,
      level,
      context: context || 'Application',
      message: typeof message === 'object' ? JSON.stringify(message) : message,
    });
  }

  log(message: any, context?: string) {
    console.log(this.formatMessage('INFO', message, context));
  }

  error(message: any, trace?: string, context?: string) {
    const store = traceStorage.getStore();
    const currentTraceId = store?.traceId || 'system';

    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        traceId: currentTraceId,
        level: 'ERROR',
        context: context || 'Application',
        message: typeof message === 'object' ? JSON.stringify(message) : message,
        errorDetails: trace || undefined,
      })
    );
  }

  warn(message: any, context?: string) {
    console.warn(this.formatMessage('WARN', message, context));
  }

  debug(message: any, context?: string) {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(this.formatMessage('DEBUG', message, context));
    }
  }

  verbose(message: any, context?: string) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(this.formatMessage('VERBOSE', message, context));
    }
  }
}
