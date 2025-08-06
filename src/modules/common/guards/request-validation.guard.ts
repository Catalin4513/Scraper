import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { getSupportedDomains } from '../configs/site-configs';
import { ConfigService } from '../../../config';

@Injectable()
export class RequestValidationGuard implements CanActivate {
  private readonly logger = new Logger(RequestValidationGuard.name);

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    
    // Skip validation for non-scraping endpoints
    if (!this.isScrapeEndpoint(request)) {
      return true;
    }

    try {
      this.validateRequest(request);
      return true;
    } catch (error) {
      this.logger.warn(`Request validation failed: ${error.message}`);
      throw error;
    }
  }

  private isScrapeEndpoint(request: Request): boolean {
    return request.url.startsWith('/scrape') && request.method === 'POST';
  }

  private validateRequest(request: Request): void {
    const { url, productLimit } = request.body;

    // Validate URL presence and format
    if (!url) {
      throw new BadRequestException('URL is required');
    }

    if (typeof url !== 'string') {
      throw new BadRequestException('URL must be a string');
    }

    // Validate URL format
    try {
      const urlObj = new URL(url);
      
      // Only allow HTTP and HTTPS
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        throw new BadRequestException('Only HTTP and HTTPS protocols are allowed');
      }
    } catch (error) {
      throw new BadRequestException('Invalid URL format');
    }

    // Validate domain support
    const supportedDomains = getSupportedDomains();
    const urlObj = new URL(url);
    const domain = urlObj.hostname.toLowerCase();
    
    const isSupported = supportedDomains.some(supportedDomain => 
      domain === supportedDomain || domain.endsWith(`.${supportedDomain}`)
    );

    if (!isSupported) {
      throw new BadRequestException(
        `Domain ${domain} is not supported. Supported domains: ${supportedDomains.join(', ')}`
      );
    }

    // Validate productLimit if provided
    if (productLimit !== undefined) {
      if (typeof productLimit !== 'number') {
        throw new BadRequestException('Product limit must be a number');
      }

      const maxProductLimit = this.configService.scraper.maxProductLimit;
      if (productLimit < 1 || productLimit > maxProductLimit) {
        throw new BadRequestException(`Product limit must be between 1 and ${maxProductLimit}`);
      }

      if (!Number.isInteger(productLimit)) {
        throw new BadRequestException('Product limit must be an integer');
      }
    }

    // Additional security checks
    this.performSecurityChecks(request);
  }

  private performSecurityChecks(request: Request): void {
    const { url } = request.body;
    const urlObj = new URL(url);

    // Block internal/private IP addresses
    const hostname = urlObj.hostname;
    if (this.isInternalHost(hostname)) {
      throw new BadRequestException('Requests to internal addresses are not allowed');
    }

    // Block non-standard ports for security
    const port = urlObj.port;
    if (port && !['80', '443', '8080', '8443'].includes(port)) {
      throw new BadRequestException('Only standard HTTP/HTTPS ports are allowed');
    }

    // Validate request headers for suspicious patterns
    const userAgent = request.headers['user-agent'];
    if (!userAgent || userAgent.length < 10) {
      this.logger.warn('Suspicious request: Missing or short user-agent');
    }
  }

  private isInternalHost(hostname: string): boolean {
    // Check for localhost variants
    if (['localhost', '127.0.0.1', '::1'].includes(hostname.toLowerCase())) {
      return true;
    }

    // Check for private IP ranges (basic check)
    const privateRanges = [
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^169\.254\./, // Link-local
    ];

    return privateRanges.some(range => range.test(hostname));
  }
}