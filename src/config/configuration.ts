import * as Joi from 'joi';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  corsEnabled: boolean;
  globalPrefix: string;
}

export interface PuppeteerConfig {
  executablePath: string;
  skipChromiumDownload: boolean;
  headless: boolean;
  timeout: number;
  args: string[];
}

export interface ScraperConfig {
  maxConcurrentJobs: number;
  defaultProductLimit: number;
  requestTimeoutMs: number;
  maxProductLimit: number;
  jobCleanupIntervalMs: number;
}

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  skipSuccessfulRequests: boolean;
  skipFailedRequests: boolean;
}

export interface LoggingConfig {
  level: string;
  enableFileLogging: boolean;
  logDir: string;
  maxFiles: string;
  maxSize: string;
}

export interface RedisConfig {
  url?: string;
  host: string;
  port: number;
  password?: string;
  ttl: number;
  enabled: boolean;
}

export interface Configuration {
  app: AppConfig;
  puppeteer: PuppeteerConfig;
  scraper: ScraperConfig;
  rateLimit: RateLimitConfig;
  logging: LoggingConfig;
  redis: RedisConfig;
}

export const configurationSchema = Joi.object({
  // App Configuration
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(3000),
  CORS_ENABLED: Joi.boolean().default(true),
  GLOBAL_PREFIX: Joi.string().default('api'),

  // Puppeteer Configuration
  PUPPETEER_EXECUTABLE_PATH: Joi.string().allow('').default(''),
  PUPPETEER_SKIP_CHROMIUM_DOWNLOAD: Joi.boolean().default(false),
  PUPPETEER_HEADLESS: Joi.boolean().default(true),
  PUPPETEER_TIMEOUT: Joi.number().integer().min(1000).default(30000),
  PUPPETEER_ARGS: Joi.string().default('--no-sandbox,--disable-setuid-sandbox,--disable-dev-shm-usage'),

  // Scraper Configuration
  MAX_CONCURRENT_JOBS: Joi.number().integer().min(1).max(20).default(5),
  DEFAULT_PRODUCT_LIMIT: Joi.number().integer().min(1).max(1000).default(50),
  REQUEST_TIMEOUT_MS: Joi.number().integer().min(1000).default(30000),
  MAX_PRODUCT_LIMIT: Joi.number().integer().min(1).max(5000).default(1000),
  JOB_CLEANUP_INTERVAL_MS: Joi.number().integer().min(60000).default(300000), // 5 minutes

  // Rate Limiting Configuration
  RATE_LIMIT_WINDOW_MS: Joi.number().integer().min(1000).default(60000), // 1 minute
  RATE_LIMIT_MAX_REQUESTS: Joi.number().integer().min(1).default(100),
  RATE_LIMIT_SKIP_SUCCESSFUL: Joi.boolean().default(false),
  RATE_LIMIT_SKIP_FAILED: Joi.boolean().default(false),

  // Logging Configuration
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug', 'verbose').default('info'),
  LOG_ENABLE_FILE: Joi.boolean().default(false),
  LOG_DIR: Joi.string().default('./logs'),
  LOG_MAX_FILES: Joi.string().default('5d'),
  LOG_MAX_SIZE: Joi.string().default('20m'),

  // Redis Configuration
  REDIS_URL: Joi.string().uri().optional(),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().optional(),
  REDIS_TTL: Joi.number().integer().min(60).default(3600), // 1 hour
  REDIS_ENABLED: Joi.boolean().default(false),
});

export default (): Configuration => {
  const values = {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    CORS_ENABLED: process.env.CORS_ENABLED,
    GLOBAL_PREFIX: process.env.GLOBAL_PREFIX,

    PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH,
    PUPPETEER_SKIP_CHROMIUM_DOWNLOAD: process.env.PUPPETEER_SKIP_CHROMIUM_DOWNLOAD,
    PUPPETEER_HEADLESS: process.env.PUPPETEER_HEADLESS,
    PUPPETEER_TIMEOUT: process.env.PUPPETEER_TIMEOUT,
    PUPPETEER_ARGS: process.env.PUPPETEER_ARGS,

    MAX_CONCURRENT_JOBS: process.env.MAX_CONCURRENT_JOBS,
    DEFAULT_PRODUCT_LIMIT: process.env.DEFAULT_PRODUCT_LIMIT,
    REQUEST_TIMEOUT_MS: process.env.REQUEST_TIMEOUT_MS,
    MAX_PRODUCT_LIMIT: process.env.MAX_PRODUCT_LIMIT,
    JOB_CLEANUP_INTERVAL_MS: process.env.JOB_CLEANUP_INTERVAL_MS,

    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS,
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS,
    RATE_LIMIT_SKIP_SUCCESSFUL: process.env.RATE_LIMIT_SKIP_SUCCESSFUL,
    RATE_LIMIT_SKIP_FAILED: process.env.RATE_LIMIT_SKIP_FAILED,

    LOG_LEVEL: process.env.LOG_LEVEL,
    LOG_ENABLE_FILE: process.env.LOG_ENABLE_FILE,
    LOG_DIR: process.env.LOG_DIR,
    LOG_MAX_FILES: process.env.LOG_MAX_FILES,
    LOG_MAX_SIZE: process.env.LOG_MAX_SIZE,

    REDIS_URL: process.env.REDIS_URL,
    REDIS_HOST: process.env.REDIS_HOST,
    REDIS_PORT: process.env.REDIS_PORT,
    REDIS_PASSWORD: process.env.REDIS_PASSWORD,
    REDIS_TTL: process.env.REDIS_TTL,
    REDIS_ENABLED: process.env.REDIS_ENABLED,
  };

  const { error, value: validatedEnvConfig } = configurationSchema.validate(values, {
    allowUnknown: true,
    abortEarly: false,
  });

  if (error) {
    throw new Error(`Config validation failed: ${error.message}`);
  }

  return {
    app: {
      port: parseInt(validatedEnvConfig.PORT, 10),
      nodeEnv: validatedEnvConfig.NODE_ENV,
      corsEnabled: validatedEnvConfig.CORS_ENABLED === 'true' || validatedEnvConfig.CORS_ENABLED === true,
      globalPrefix: validatedEnvConfig.GLOBAL_PREFIX,
    },
    puppeteer: {
      executablePath: validatedEnvConfig.PUPPETEER_EXECUTABLE_PATH,
      skipChromiumDownload: validatedEnvConfig.PUPPETEER_SKIP_CHROMIUM_DOWNLOAD === 'true' || validatedEnvConfig.PUPPETEER_SKIP_CHROMIUM_DOWNLOAD === true,
      headless: validatedEnvConfig.PUPPETEER_HEADLESS === 'true' || validatedEnvConfig.PUPPETEER_HEADLESS === true,
      timeout: parseInt(validatedEnvConfig.PUPPETEER_TIMEOUT, 10),
      args: validatedEnvConfig.PUPPETEER_ARGS.split(','),
    },
    scraper: {
      maxConcurrentJobs: parseInt(validatedEnvConfig.MAX_CONCURRENT_JOBS, 10),
      defaultProductLimit: parseInt(validatedEnvConfig.DEFAULT_PRODUCT_LIMIT, 10),
      requestTimeoutMs: parseInt(validatedEnvConfig.REQUEST_TIMEOUT_MS, 10),
      maxProductLimit: parseInt(validatedEnvConfig.MAX_PRODUCT_LIMIT, 10),
      jobCleanupIntervalMs: parseInt(validatedEnvConfig.JOB_CLEANUP_INTERVAL_MS, 10),
    },
    rateLimit: {
      windowMs: parseInt(validatedEnvConfig.RATE_LIMIT_WINDOW_MS, 10),
      maxRequests: parseInt(validatedEnvConfig.RATE_LIMIT_MAX_REQUESTS, 10),
      skipSuccessfulRequests: validatedEnvConfig.RATE_LIMIT_SKIP_SUCCESSFUL === 'true' || validatedEnvConfig.RATE_LIMIT_SKIP_SUCCESSFUL === true,
      skipFailedRequests: validatedEnvConfig.RATE_LIMIT_SKIP_FAILED === 'true' || validatedEnvConfig.RATE_LIMIT_SKIP_FAILED === true,
    },
    logging: {
      level: validatedEnvConfig.LOG_LEVEL,
      enableFileLogging: validatedEnvConfig.LOG_ENABLE_FILE === 'true' || validatedEnvConfig.LOG_ENABLE_FILE === true,
      logDir: validatedEnvConfig.LOG_DIR,
      maxFiles: validatedEnvConfig.LOG_MAX_FILES,
      maxSize: validatedEnvConfig.LOG_MAX_SIZE,
    },
    redis: {
      url: validatedEnvConfig.REDIS_URL,
      host: validatedEnvConfig.REDIS_HOST,
      port: parseInt(validatedEnvConfig.REDIS_PORT, 10),
      password: validatedEnvConfig.REDIS_PASSWORD,
      ttl: parseInt(validatedEnvConfig.REDIS_TTL, 10),
      enabled: validatedEnvConfig.REDIS_ENABLED === 'true' || validatedEnvConfig.REDIS_ENABLED === true,
    },
  };
};