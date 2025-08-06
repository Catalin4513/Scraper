import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import {
  AppConfig,
  PuppeteerConfig,
  ScraperConfig,
  RateLimitConfig,
  LoggingConfig,
  RedisConfig,
  Configuration,
} from './configuration';
import { ConfigValidator } from './config.validator';

@Injectable()
export class ConfigService {
  constructor(private readonly nestConfigService: NestConfigService<Configuration>) {}

  get app(): AppConfig {
    return this.nestConfigService.get<AppConfig>('app', { infer: true });
  }

  get puppeteer(): PuppeteerConfig {
    return this.nestConfigService.get<PuppeteerConfig>('puppeteer', { infer: true });
  }

  get scraper(): ScraperConfig {
    return this.nestConfigService.get<ScraperConfig>('scraper', { infer: true });
  }

  get rateLimit(): RateLimitConfig {
    return this.nestConfigService.get<RateLimitConfig>('rateLimit', { infer: true });
  }

  get logging(): LoggingConfig {
    return this.nestConfigService.get<LoggingConfig>('logging', { infer: true });
  }

  get redis(): RedisConfig {
    return this.nestConfigService.get<RedisConfig>('redis', { infer: true });
  }

  // Convenience methods for frequently used values
  get port(): number {
    return this.app.port;
  }

  get nodeEnv(): string {
    return this.app.nodeEnv;
  }

  get isDevelopment(): boolean {
    return this.app.nodeEnv === 'development';
  }

  get isProduction(): boolean {
    return this.app.nodeEnv === 'production';
  }

  get isTest(): boolean {
    return this.app.nodeEnv === 'test';
  }

  // Puppeteer convenience methods
  get puppeteerOptions(): any {
    const config = this.puppeteer;
    return {
      headless: config.headless,
      timeout: config.timeout,
      args: config.args,
      ...(config.executablePath && { executablePath: config.executablePath }),
    };
  }

  // Redis convenience methods
  get redisUrl(): string {
    const config = this.redis;
    if (config.url) {
      return config.url;
    }
    
    const auth = config.password ? `:${config.password}@` : '';
    return `redis://${auth}${config.host}:${config.port}`;
  }

  get isRedisEnabled(): boolean {
    return this.redis.enabled;
  }

  // Validation helper
  validateConfig(): void {
    const config = this.getAllConfig();
    
    // Critical validation (throws on failure)
    ConfigValidator.validateCriticalConfig(config);
    
    // Full validation (logs warnings but doesn't throw)
    const isValid = ConfigValidator.validate(config);
    
    // Log configuration summary
    ConfigValidator.logConfigSummary(config);
    
    if (!isValid) {
      throw new Error('Configuration validation failed. Check logs for details.');
    }
  }

  // Get full configuration object
  getAllConfig(): Configuration {
    return {
      app: this.app,
      puppeteer: this.puppeteer,
      scraper: this.scraper,
      rateLimit: this.rateLimit,
      logging: this.logging,
      redis: this.redis,
    };
  }
}