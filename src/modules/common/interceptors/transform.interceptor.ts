import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request, Response } from 'express';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  timestamp: string;
  path: string;
  requestId?: string;
  meta?: {
    totalItems?: number;
    page?: number;
    limit?: number;
  };
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        // For file downloads and raw responses, don't transform
        if (this.shouldSkipTransform(request, response)) {
          return data;
        }

        const transformedResponse: ApiResponse<T> = {
          success: true,
          data,
          timestamp: new Date().toISOString(),
          path: request.url,
        };

        // Add request ID if available
        if (request['requestId']) {
          transformedResponse.requestId = request['requestId'];
        }

        // Add success message for certain operations
        if (this.isSuccessOperation(request)) {
          transformedResponse.message = this.getSuccessMessage(request);
        }

        // Add pagination metadata if applicable
        const meta = this.extractMetadata(data);
        if (meta) {
          transformedResponse.meta = meta;
        }

        return transformedResponse;
      }),
    );
  }

  private shouldSkipTransform(request: Request, response: Response): boolean {
    // Skip transformation for:
    // 1. File downloads (CSV results)
    // 2. Health checks
    // 3. Already set content-type indicates raw response
    const contentType = response.getHeader('content-type');
    const contentTypeCheck = contentType ? contentType.toString().includes('text/csv') : false;
    
    return (
      request.url.includes('/results') ||
      request.url.includes('/health') ||
      contentTypeCheck
    );
  }

  private isSuccessOperation(request: Request): boolean {
    return request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE';
  }

  private getSuccessMessage(request: Request): string {
    const { method, url } = request;
    
    if (method === 'POST' && url.includes('/scrape')) {
      return 'Scraping job created successfully';
    }
    
    if (method === 'DELETE' && url.includes('/scrape')) {
      return 'Job cancelled successfully';
    }

    return 'Operation completed successfully';
  }

  private extractMetadata(data: any): any {
    // Extract metadata from certain response types
    if (data && typeof data === 'object') {
      const meta = {};
      
      // Check if data has pagination info
      if ('totalItems' in data) {
        meta['totalItems'] = data.totalItems;
      }
      
      if ('page' in data) {
        meta['page'] = data.page;
      }
      
      if ('limit' in data) {
        meta['limit'] = data.limit;
      }

      // Check if data is an array (could indicate list response)
      if (Array.isArray(data)) {
        meta['totalItems'] = data.length;
      }

      return Object.keys(meta).length > 0 ? meta : null;
    }

    return null;
  }
}