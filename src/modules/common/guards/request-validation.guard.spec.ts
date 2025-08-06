import { ExecutionContext, BadRequestException } from '@nestjs/common';
import { RequestValidationGuard } from './request-validation.guard';
import { createMockConfigService } from '../../../config/config.service.mock';

describe('RequestValidationGuard', () => {
  let guard: RequestValidationGuard;

  beforeEach(async () => {
    const mockConfigService = createMockConfigService();
    guard = new RequestValidationGuard(mockConfigService);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow non-scrape endpoints', () => {
    const mockRequest = {
      url: '/health',
      method: 'GET',
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('should validate scrape endpoints with valid data', () => {
    const mockRequest = {
      url: '/scrape',
      method: 'POST',
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible test browser)',
      },
      body: {
        url: 'https://valdimobila.md/products',
        productLimit: 15, // Within the mock config limit of 20
      },
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('should reject scrape requests without URL', () => {
    const mockRequest = {
      url: '/scrape',
      method: 'POST',
      headers: { 'user-agent': 'test-browser' },
      body: {},
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    expect(() => guard.canActivate(mockContext)).toThrow(BadRequestException);
  });

  it('should reject scrape requests with invalid URL', () => {
    const mockRequest = {
      url: '/scrape',
      method: 'POST',
      headers: { 'user-agent': 'test-browser' },
      body: {
        url: 'not-a-url',
      },
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    expect(() => guard.canActivate(mockContext)).toThrow(BadRequestException);
  });

  it('should reject requests to internal addresses', () => {
    const mockRequest = {
      url: '/scrape',
      method: 'POST',
      headers: { 'user-agent': 'test-browser' },
      body: {
        url: 'http://localhost/test',
      },
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    expect(() => guard.canActivate(mockContext)).toThrow(BadRequestException);
  });

  it('should reject invalid product limits', () => {
    const mockRequest = {
      url: '/scrape',
      method: 'POST',
      headers: { 'user-agent': 'test-browser' },
      body: {
        url: 'https://valdimobila.md/products',
        productLimit: 25, // Too high for mock config (max 20)
      },
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;

    expect(() => guard.canActivate(mockContext)).toThrow(BadRequestException);
  });
});