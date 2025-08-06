# Configuration Management Implementation

This document outlines the comprehensive configuration management system implemented for the scraper microservice.

## 📁 Configuration Structure

```
src/config/
├── configuration.ts          # Main configuration schema and validation
├── config.service.ts         # Typed configuration service
├── config.module.ts          # NestJS configuration module
├── config.validator.ts       # Configuration validation utilities
├── config.service.mock.ts    # Mock service for testing
└── index.ts                  # Exports
```

## 🔧 Environment Files

- `.env.development` - Development environment settings
- `.env.production` - Production environment settings  
- `.env.test` - Test environment settings
- `.env.example` - Template with all available options

## ⚙️ Configuration Sections

### 1. Application Configuration
```typescript
interface AppConfig {
  port: number;           // Server port (default: 3000)
  nodeEnv: string;        // Environment (development/production/test)
  corsEnabled: boolean;   // CORS settings
  globalPrefix: string;   // API prefix (default: 'api')
}
```

### 2. Puppeteer Configuration
```typescript
interface PuppeteerConfig {
  executablePath: string;     // Chromium executable path
  skipChromiumDownload: boolean;
  headless: boolean;         // Headless mode
  timeout: number;          // Page timeout
  args: string[];           // Launch arguments
}
```

### 3. Scraper Configuration
```typescript
interface ScraperConfig {
  maxConcurrentJobs: number;      // Max parallel jobs
  defaultProductLimit: number;    // Default product limit
  requestTimeoutMs: number;      // HTTP timeout
  maxProductLimit: number;       // Maximum products per job
  jobCleanupIntervalMs: number;  // Job cleanup frequency
}
```

### 4. Rate Limiting Configuration
```typescript
interface RateLimitConfig {
  windowMs: number;              // Time window
  maxRequests: number;           // Max requests per window
  skipSuccessfulRequests: boolean;
  skipFailedRequests: boolean;
}
```

### 5. Logging Configuration
```typescript
interface LoggingConfig {
  level: string;              // Log level (error/warn/info/debug/verbose)
  enableFileLogging: boolean; // File logging
  logDir: string;            // Log directory
  maxFiles: string;          // Log rotation
  maxSize: string;           // Max log file size
}
```

### 6. Redis Configuration
```typescript
interface RedisConfig {
  url?: string;       // Redis URL (optional)
  host: string;       // Redis host
  port: number;       // Redis port
  password?: string;  // Redis password (optional)
  ttl: number;        // Cache TTL
  enabled: boolean;   // Enable/disable Redis
}
```

## 🛡️ Validation Features

### Schema Validation with Joi
- **Type Validation**: Ensures all values are correct types
- **Range Validation**: Validates numeric ranges (e.g., port 1-65535)
- **Enum Validation**: Validates allowed values (e.g., NODE_ENV options)
- **Required Fields**: Ensures critical configuration is present

### Custom Validation
```typescript
ConfigValidator.validate(config)          // Full validation
ConfigValidator.validateCriticalConfig()  // Critical-only validation
ConfigValidator.logConfigSummary()       // Configuration summary
```

### Validation Rules
- **Port**: 1-65535
- **Concurrent Jobs**: 1-20
- **Product Limits**: 1-5000
- **Timeouts**: Minimum 1000ms
- **Log Levels**: error/warn/info/debug/verbose
- **Redis TTL**: Minimum 60 seconds

## 🚀 Usage Examples

### Accessing Configuration
```typescript
@Injectable()
export class MyService {
  constructor(private readonly configService: ConfigService) {}

  someMethod() {
    const port = this.configService.port;
    const puppeteerOpts = this.configService.puppeteerOptions;
    const isProduction = this.configService.isProduction;
    
    // Access specific configuration sections
    const scraperConfig = this.configService.scraper;
    const rateLimitConfig = this.configService.rateLimit;
  }
}
```

### Environment-Specific Loading
```typescript
// Automatically loads based on NODE_ENV
// .env.development (NODE_ENV=development)
// .env.production (NODE_ENV=production)
// .env.test (NODE_ENV=test)
```

### Docker Configuration
```yaml
environment:
  - NODE_ENV=production
  - PORT=3000
  - MAX_CONCURRENT_JOBS=5
  - DEFAULT_PRODUCT_LIMIT=50
  - RATE_LIMIT_MAX_REQUESTS=100
  - PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
```

## 🔄 Integration Points

### Services Updated
- **BrowserService**: Uses Puppeteer configuration
- **JobService**: Uses scraper limits and cleanup intervals
- **Guards**: Use rate limiting and validation settings
- **Interceptors**: Use timeout configuration

### Global Providers
```typescript
// Rate limiting with configuration
{
  provide: APP_GUARD,
  useFactory: (config: ConfigService) => new RateLimitGuard(config),
  inject: [ConfigService],
}

// Timeout interceptor with configuration
{
  provide: APP_INTERCEPTOR,
  useFactory: (config: ConfigService) => new TimeoutInterceptor(config),
  inject: [ConfigService],
}
```

## 🧪 Testing Support

### Mock Configuration Service
```typescript
const mockConfig = createMockConfigService({
  scraper: {
    maxConcurrentJobs: 2,
    defaultProductLimit: 5,
  }
});

const service = new MyService(mockConfig);
```

### Test Environment
- Separate `.env.test` with test-optimized settings
- Reduced timeouts and limits for faster tests
- Disabled external dependencies (Redis, etc.)

## 📊 Configuration Summary

On startup, the application logs a comprehensive configuration summary:

```
=== Configuration Summary ===
Environment: development
Port: 3000
CORS: enabled
Max Concurrent Jobs: 3
Default Product Limit: 20
Rate Limit: 1000 req/60000ms
Puppeteer Headless: true
Redis: disabled
Log Level: debug
=============================
```

## 🔒 Security Features

- **Environment Variable Validation**: Prevents invalid configurations
- **Type Safety**: TypeScript interfaces ensure correct usage
- **Sensitive Data**: Password fields marked as optional
- **Production Defaults**: Secure defaults for production environment
- **Schema Validation**: Joi schema prevents configuration errors

## 🐛 Error Handling

- **Startup Validation**: Application fails fast on invalid configuration
- **Detailed Error Messages**: Clear validation error descriptions
- **Critical vs Warning**: Separates critical from non-critical errors
- **Configuration Summary**: Logs current settings for troubleshooting

## 🚢 Deployment

### Environment File Structure
```
production/
├── .env.production     # Production settings
└── docker-compose.yml  # Container configuration

development/
├── .env.development    # Development settings
└── .env.local         # Local overrides
```

### Best Practices
1. **Never commit sensitive values** to version control
2. **Use environment-specific files** for different deployments
3. **Validate configuration** before application starts
4. **Monitor configuration changes** in production
5. **Document all configuration options** in `.env.example`

This configuration management system provides a robust, type-safe, and validated approach to handling application settings across all environments.