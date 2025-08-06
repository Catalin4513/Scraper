import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { RateLimitGuard } from './rate-limit.guard';
import { createMockConfigService } from '../../../config/config.service.mock';

describe('RateLimitGuard', () => {
  let guard: RateLimitGuard;

  beforeEach(async () => {
    const mockConfigService = createMockConfigService({
      rateLimit: {
        windowMs: 1000,
        maxRequests: 2,
        skipSuccessfulRequests: false,
        skipFailedRequests: false,
      }
    });
    
    guard = new RateLimitGuard(mockConfigService);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow requests within rate limit', () => {
    const mockRequest = {
      connection: { remoteAddress: '127.0.0.1' },
      headers: {},
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    expect(guard.canActivate(mockContext)).toBe(true);
    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('should block requests exceeding rate limit', () => {
    const mockRequest = {
      connection: { remoteAddress: '127.0.0.1' },
      headers: {},
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    guard.canActivate(mockContext);
    guard.canActivate(mockContext);

    expect(() => guard.canActivate(mockContext)).toThrow(HttpException);
  });

  it('should handle different IP addresses separately', () => {
    const mockRequest1 = {
      connection: { remoteAddress: '127.0.0.1' },
      headers: {},
    };

    const mockRequest2 = {
      connection: { remoteAddress: '127.0.0.2' },
      headers: {},
    };

    const mockContext1 = {
      switchToHttp: () => ({
        getRequest: () => mockRequest1,
      }),
    } as ExecutionContext;

    const mockContext2 = {
      switchToHttp: () => ({
        getRequest: () => mockRequest2,
      }),
    } as ExecutionContext;

    guard.canActivate(mockContext1);
    guard.canActivate(mockContext1);

    // Should still allow requests from different IP
    expect(guard.canActivate(mockContext2)).toBe(true);
  });
});