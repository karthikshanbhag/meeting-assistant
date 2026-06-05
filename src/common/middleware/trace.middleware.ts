import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { AsyncLocalStorage } from 'async_hooks';

export interface TraceContext {
  traceId: string;
}

export const traceStorage = new AsyncLocalStorage<TraceContext>();

@Injectable()
export class TraceMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const traceIdHeader = req.header('x-trace-id') || req.header('trace-id');
    const traceId = traceIdHeader || randomUUID();

    (req as any).traceId = traceId;
    res.setHeader('x-trace-id', traceId);

    traceStorage.run({ traceId }, () => {
      next();
    });
  }
}
