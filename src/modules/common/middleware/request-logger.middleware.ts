import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestLoggerMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip, headers } = req;
    const userAgent = headers['user-agent'] || '';
    const startTime = Date.now();

    // Generate request ID if not already present
    const requestId = req['requestId'] || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    req['requestId'] = requestId;

    // Log the incoming request
    this.logger.log(
      `[${requestId}] ${method} ${originalUrl} - IP: ${ip} - User-Agent: ${userAgent}`,
    );

    // Log request body for POST/PUT requests (excluding sensitive data)
    if (['POST', 'PUT', 'PATCH'].includes(method) && req.body) {
      const sanitizedBody = this.sanitizeBody(req.body);
      this.logger.debug(
        `[${requestId}] Request Body: ${JSON.stringify(sanitizedBody)}`,
      );
    }

    // Log query parameters if present
    if (Object.keys(req.query).length > 0) {
      this.logger.debug(
        `[${requestId}] Query Parameters: ${JSON.stringify(req.query)}`,
      );
    }

    // Override the end method to log the response
    const originalEnd = res.end;
    res.end = function(chunk?: any, encoding?: any, cb?: any) {
      const duration = Date.now() - startTime;
      const logger = new Logger(RequestLoggerMiddleware.name);
      
      logger.log(
        `[${requestId}] ${method} ${originalUrl} - ${res.statusCode} - ${duration}ms`,
      );

      // Call the original end method
      return originalEnd.call(res, chunk, encoding, cb);
    };

    next();
  }

  private sanitizeBody(body: any): any {
    if (!body || typeof body !== 'object') {
      return body;
    }

    const sensitiveFields = ['password', 'token', 'secret', 'key', 'auth'];
    const sanitized = { ...body };

    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    }

    return sanitized;
  }
}