import { ConfigService } from './config.service';
import { Configuration } from './configuration';

export const createMockConfigService = (overrides?: Partial<Configuration>): ConfigService => {
  const defaultConfig: Configuration = {
    app: {
      port: 3000,
      nodeEnv: 'test',
      corsEnabled: true,
      globalPrefix: 'api',
    },
    puppeteer: {
      executablePath: '',
      skipChromiumDownload: false,
      headless: true,
      timeout: 10000,
      args: ['--no-sandbox'],
    },
    scraper: {
      maxConcurrentJobs: 2,
      defaultProductLimit: 5,
      requestTimeoutMs: 10000,
      maxProductLimit: 20,
      jobCleanupIntervalMs: 60000,
    },
    rateLimit: {
      windowMs: 60000,
      maxRequests: 10000,
      skipSuccessfulRequests: true,
      skipFailedRequests: true,
    },
    logging: {
      level: 'error',
      enableFileLogging: false,
      logDir: './test-logs',
      maxFiles: '1d',
      maxSize: '5m',
    },
    redis: {
      host: 'localhost',
      port: 6379,
      ttl: 300,
      enabled: false,
    },
  };

  const config = { ...defaultConfig, ...overrides };

  // Create a mock ConfigService
  const mockConfigService = {
    get app() { return config.app; },
    get puppeteer() { return config.puppeteer; },
    get scraper() { return config.scraper; },
    get rateLimit() { return config.rateLimit; },
    get logging() { return config.logging; },
    get redis() { return config.redis; },
    get port() { return config.app.port; },
    get nodeEnv() { return config.app.nodeEnv; },
    get isDevelopment() { return config.app.nodeEnv === 'development'; },
    get isProduction() { return config.app.nodeEnv === 'production'; },
    get isTest() { return config.app.nodeEnv === 'test'; },
    get puppeteerOptions() {
      return {
        headless: config.puppeteer.headless,
        timeout: config.puppeteer.timeout,
        args: config.puppeteer.args,
        ...(config.puppeteer.executablePath && { executablePath: config.puppeteer.executablePath }),
      };
    },
    get redisUrl() {
      const auth = config.redis.password ? `:${config.redis.password}@` : '';
      return `redis://${auth}${config.redis.host}:${config.redis.port}`;
    },
    get isRedisEnabled() { return config.redis.enabled; },
    validateConfig() { /* no-op for tests */ },
    getAllConfig() { return config; },
  } as ConfigService;

  return mockConfigService;
};