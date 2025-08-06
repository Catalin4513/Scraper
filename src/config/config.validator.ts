import { Logger } from '@nestjs/common';
import { Configuration } from './configuration';

export class ConfigValidator {
  private static readonly logger = new Logger(ConfigValidator.name);

  static validate(config: Configuration): boolean {
    const errors: string[] = [];

    // Validate app configuration
    if (config.app.port < 1 || config.app.port > 65535) {
      errors.push(`Invalid port: ${config.app.port}. Must be between 1 and 65535.`);
    }

    if (!['development', 'production', 'test'].includes(config.app.nodeEnv)) {
      errors.push(`Invalid NODE_ENV: ${config.app.nodeEnv}. Must be development, production, or test.`);
    }

    // Validate puppeteer configuration
    if (config.puppeteer.timeout < 1000) {
      errors.push(`Invalid Puppeteer timeout: ${config.puppeteer.timeout}. Must be at least 1000ms.`);
    }

    // Validate scraper configuration
    if (config.scraper.maxConcurrentJobs < 1 || config.scraper.maxConcurrentJobs > 20) {
      errors.push(`Invalid max concurrent jobs: ${config.scraper.maxConcurrentJobs}. Must be between 1 and 20.`);
    }

    if (config.scraper.defaultProductLimit < 1 || config.scraper.defaultProductLimit > config.scraper.maxProductLimit) {
      errors.push(`Invalid default product limit: ${config.scraper.defaultProductLimit}. Must be between 1 and ${config.scraper.maxProductLimit}.`);
    }

    if (config.scraper.requestTimeoutMs < 1000) {
      errors.push(`Invalid request timeout: ${config.scraper.requestTimeoutMs}. Must be at least 1000ms.`);
    }

    if (config.scraper.jobCleanupIntervalMs < 60000) {
      errors.push(`Invalid job cleanup interval: ${config.scraper.jobCleanupIntervalMs}. Must be at least 60000ms (1 minute).`);
    }

    // Validate rate limiting configuration
    if (config.rateLimit.windowMs < 1000) {
      errors.push(`Invalid rate limit window: ${config.rateLimit.windowMs}. Must be at least 1000ms.`);
    }

    if (config.rateLimit.maxRequests < 1) {
      errors.push(`Invalid max requests: ${config.rateLimit.maxRequests}. Must be at least 1.`);
    }

    // Validate logging configuration
    const validLogLevels = ['error', 'warn', 'info', 'debug', 'verbose'];
    if (!validLogLevels.includes(config.logging.level)) {
      errors.push(`Invalid log level: ${config.logging.level}. Must be one of: ${validLogLevels.join(', ')}.`);
    }

    // Validate Redis configuration (if enabled)
    if (config.redis.enabled) {
      if (!config.redis.host) {
        errors.push('Redis host is required when Redis is enabled.');
      }

      if (config.redis.port < 1 || config.redis.port > 65535) {
        errors.push(`Invalid Redis port: ${config.redis.port}. Must be between 1 and 65535.`);
      }

      if (config.redis.ttl < 60) {
        errors.push(`Invalid Redis TTL: ${config.redis.ttl}. Must be at least 60 seconds.`);
      }
    }

    // Log validation results
    if (errors.length > 0) {
      this.logger.error('Configuration validation failed:');
      errors.forEach(error => this.logger.error(`  - ${error}`));
      return false;
    }

    this.logger.log('Configuration validation passed');
    return true;
  }

  static validateCriticalConfig(config: Configuration): void {
    const criticalErrors: string[] = [];

    // Critical validations that should prevent startup
    if (!config.app.port) {
      criticalErrors.push('PORT is required');
    }

    if (!config.app.nodeEnv) {
      criticalErrors.push('NODE_ENV is required');
    }

    if (criticalErrors.length > 0) {
      const errorMessage = `Critical configuration errors: ${criticalErrors.join(', ')}`;
      this.logger.error(errorMessage);
      throw new Error(errorMessage);
    }
  }

  static logConfigSummary(config: Configuration): void {
    this.logger.log('=== Configuration Summary ===');
    this.logger.log(`Environment: ${config.app.nodeEnv}`);
    this.logger.log(`Port: ${config.app.port}`);
    this.logger.log(`CORS: ${config.app.corsEnabled ? 'enabled' : 'disabled'}`);
    this.logger.log(`Global Prefix: /${config.app.globalPrefix}`);
    this.logger.log(`Max Concurrent Jobs: ${config.scraper.maxConcurrentJobs}`);
    this.logger.log(`Default Product Limit: ${config.scraper.defaultProductLimit}`);
    this.logger.log(`Max Product Limit: ${config.scraper.maxProductLimit}`);
    this.logger.log(`Request Timeout: ${config.scraper.requestTimeoutMs}ms`);
    this.logger.log(`Rate Limit: ${config.rateLimit.maxRequests} req/${config.rateLimit.windowMs}ms`);
    this.logger.log(`Puppeteer Headless: ${config.puppeteer.headless}`);
    this.logger.log(`Puppeteer Timeout: ${config.puppeteer.timeout}ms`);
    this.logger.log(`Redis: ${config.redis.enabled ? 'enabled' : 'disabled'}`);
    this.logger.log(`Log Level: ${config.logging.level}`);
    this.logger.log(`File Logging: ${config.logging.enableFileLogging ? 'enabled' : 'disabled'}`);
    this.logger.log('=============================');
  }
}