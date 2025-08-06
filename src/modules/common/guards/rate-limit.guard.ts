import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { ConfigService } from '../../../config';

interface ClientRecord {
  requests: number[];
  lastReset: number;
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger(RateLimitGuard.name);
  private readonly clients = new Map<string, ClientRecord>();

  constructor(private readonly configService: ConfigService) {
    // Clean up old records every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const clientId = this.getClientId(request);
    const now = Date.now();
    const config = this.configService.rateLimit;

    let clientRecord = this.clients.get(clientId);

    if (!clientRecord) {
      clientRecord = {
        requests: [now],
        lastReset: now,
      };
      this.clients.set(clientId, clientRecord);
      return true;
    }

    // Remove old requests outside the time window
    clientRecord.requests = clientRecord.requests.filter(
      (timestamp) => now - timestamp < config.windowMs,
    );

    if (clientRecord.requests.length >= config.maxRequests) {
      const resetTime = Math.ceil(
        (clientRecord.requests[0] + config.windowMs - now) / 1000,
      );

      this.logger.warn(
        `Rate limit exceeded for client: ${clientId}. Reset in ${resetTime}s`,
      );

      throw new HttpException(
        {
          message: 'Too many requests',
          retryAfter: resetTime,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Add current request
    clientRecord.requests.push(now);
    clientRecord.lastReset = now;

    return true;
  }

  private getClientId(request: Request): string {
    // Try to get client IP from various headers
    const forwarded = request.headers['x-forwarded-for'];
    const realIp = request.headers['x-real-ip'];
    const ip = forwarded || realIp || request.connection.remoteAddress || 'unknown';
    
    // Normalize IP (take first if multiple)
    return Array.isArray(ip) ? ip[0] : ip.toString().split(',')[0].trim();
  }

  private cleanup(): void {
    const now = Date.now();
    const config = this.configService.rateLimit;
    const cutoff = now - config.windowMs * 2; // Keep records for 2x window time

    for (const [clientId, record] of this.clients.entries()) {
      if (record.lastReset < cutoff) {
        this.clients.delete(clientId);
      }
    }

    this.logger.debug(`Cleaned up old rate limit records. Active clients: ${this.clients.size}`);
  }
}