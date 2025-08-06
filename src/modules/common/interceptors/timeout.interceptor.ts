import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  RequestTimeoutException,
} from '@nestjs/common';
import { Observable, TimeoutError } from 'rxjs';
import { timeout, catchError } from 'rxjs/operators';
import { ConfigService } from '../../../config';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  constructor(private readonly configService: ConfigService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const defaultTimeout = this.configService.scraper.requestTimeoutMs;
    const requestTimeout = request.headers['x-timeout'] 
      ? parseInt(request.headers['x-timeout'], 10) 
      : defaultTimeout;

    return next.handle().pipe(
      timeout(requestTimeout),
      catchError((error) => {
        if (error instanceof TimeoutError) {
          throw new RequestTimeoutException(
            `Request timeout after ${requestTimeout}ms`,
          );
        }
        throw error;
      }),
    );
  }
}