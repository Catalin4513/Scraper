# NestJS Components Added

This document outlines all the NestJS components that have been added to make the scraper microservice production-ready.

## 🛡️ Guards

### 1. Rate Limiting Guard
- **Location**: `src/modules/common/guards/rate-limit.guard.ts`
- **Purpose**: Protects API endpoints from abuse by limiting requests per IP
- **Configuration**: 
  - Default: 100 requests per minute per IP
  - Customizable window and request limits
  - Automatic cleanup of old records
- **Features**:
  - Per-IP rate limiting
  - Support for custom timeout headers
  - Memory-efficient with automatic cleanup

### 2. Request Validation Guard  
- **Location**: `src/modules/common/guards/request-validation.guard.ts`
- **Purpose**: Validates scraping requests for security and correctness
- **Features**:
  - Domain whitelist validation
  - URL format validation
  - Product limit validation (1-1000)
  - Security checks (blocks internal IPs, non-standard ports)
  - User-agent validation

## 🔧 Interceptors

### 1. Logging Interceptor
- **Location**: `src/modules/common/interceptors/logging.interceptor.ts`
- **Purpose**: Logs all incoming requests and responses
- **Features**:
  - Request/response timing
  - Unique request ID generation
  - Error logging with stack traces
  - User agent and IP tracking

### 2. Timeout Interceptor
- **Location**: `src/modules/common/interceptors/timeout.interceptor.ts`
- **Purpose**: Prevents long-running requests from hanging
- **Features**:
  - Default 30-second timeout
  - Custom timeout via `x-timeout` header
  - Proper timeout error handling

### 3. Transform Interceptor
- **Location**: `src/modules/common/interceptors/transform.interceptor.ts`
- **Purpose**: Standardizes API response format
- **Features**:
  - Wraps responses in consistent format
  - Adds metadata (timestamp, request ID, path)
  - Skips transformation for file downloads
  - Includes success messages for operations

## 📝 Pipes

### 1. Custom Validation Pipe
- **Location**: `src/modules/common/pipes/validation.pipe.ts`
- **Purpose**: Enhanced request validation with detailed error messages
- **Features**:
  - Uses class-validator and class-transformer
  - Detailed error message formatting
  - Whitelist and forbid unknown properties
  - Logging of validation failures

## 🚨 Filters

### 1. HTTP Exception Filter
- **Location**: `src/modules/common/filters/http-exception.filter.ts`
- **Purpose**: Global exception handling with consistent error responses
- **Features**:
  - Handles HttpException, generic Error, and unknown exceptions
  - Structured error responses with metadata
  - Request ID tracking
  - Comprehensive error logging

## 🔄 Middleware

### 1. Request Logger Middleware
- **Location**: `src/modules/common/middleware/request-logger.middleware.ts`
- **Purpose**: Logs all incoming requests at the middleware level
- **Features**:
  - Request ID generation and tracking
  - Body sanitization (removes sensitive fields)
  - Query parameter logging
  - Response time tracking

## 🏗️ Integration

### Global Configuration
All components are configured globally in `src/app.module.ts`:

```typescript
@Module({
  imports: [CommonModule, ScraperModule],
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TimeoutInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
    {
      provide: APP_PIPE,
      useClass: CustomValidationPipe,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestLoggerMiddleware)
      .forRoutes('*');
  }
}
```

### Controller-Specific Guards
The scraper controller uses additional guards:
- `@UseGuards(RequestValidationGuard)` for POST `/scrape` endpoint

## 🧪 Testing

All components include comprehensive unit tests:
- `rate-limit.guard.spec.ts` - Tests rate limiting functionality
- `request-validation.guard.spec.ts` - Tests request validation logic
- `http-exception.filter.spec.ts` - Tests exception handling

## 📊 Benefits

1. **Security**: Rate limiting, input validation, and internal IP blocking
2. **Observability**: Comprehensive logging and request tracking
3. **Reliability**: Timeout handling and consistent error responses
4. **Maintainability**: Modular architecture with reusable components
5. **Production-Ready**: Global exception handling and structured responses

## 🔄 Request Flow

1. **Middleware**: RequestLoggerMiddleware logs the incoming request
2. **Guards**: RateLimitGuard checks rate limits, RequestValidationGuard validates scrape requests
3. **Pipes**: CustomValidationPipe validates request DTOs
4. **Interceptors**: 
   - LoggingInterceptor logs request/response
   - TimeoutInterceptor applies timeout
   - TransformInterceptor formats response
5. **Filters**: HttpExceptionFilter handles any exceptions

This creates a robust, production-ready API with comprehensive error handling, security, and observability features.