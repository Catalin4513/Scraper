import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ConfigService } from './config';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  try {
    const app = await NestFactory.create(AppModule, {
      logger: ['error', 'warn', 'log', 'debug', 'verbose'],
    });

    const configService = app.get(ConfigService);
    
    // Validate configuration
    configService.validateConfig();
    logger.log(`Application starting in ${configService.nodeEnv} mode`);

    // Global prefix
    app.setGlobalPrefix(configService.app.globalPrefix);

    // CORS configuration
    if (configService.app.corsEnabled) {
      app.enableCors({
        origin: configService.isDevelopment ? true : false,
        credentials: true,
      });
      logger.log('CORS enabled');
    }

    // Global validation pipe (additional to the custom one for enhanced error handling)
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        disableErrorMessages: configService.isProduction,
      }),
    );

    // Swagger documentation (only in non-production environments)
    if (!configService.isProduction) {
      const config = new DocumentBuilder()
        .setTitle('Scraper Microservice API')
        .setDescription('Web scraping microservice for product data extraction')
        .setVersion('1.0')
        .addTag('scraper')
        .addTag('health')
        .build();

      const document = SwaggerModule.createDocument(app, config);
      SwaggerModule.setup('docs', app, document);
      logger.log(`Swagger documentation available at: http://localhost:${configService.port}/docs`);
    }

    // Graceful shutdown
    app.enableShutdownHooks();

    const port = configService.port;
    await app.listen(port, '0.0.0.0');

    logger.log(`🚀 Application is running on: http://localhost:${port}/${configService.app.globalPrefix}`);
    logger.log(`📊 Health check available at: http://localhost:${port}/${configService.app.globalPrefix}/health`);
    
    if (configService.isRedisEnabled) {
      logger.log(`🔗 Redis connection enabled at: ${configService.redisUrl}`);
    }
    
    logger.log(`🛡️  Rate limiting: ${configService.rateLimit.maxRequests} requests per ${configService.rateLimit.windowMs}ms`);
    logger.log(`🕷️  Max concurrent scraping jobs: ${configService.scraper.maxConcurrentJobs}`);
    
  } catch (error) {
    logger.error('Failed to start the application', error);
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  const logger = new Logger('UnhandledRejection');
  logger.error('Unhandled Rejection at Promise:', promise, 'reason:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  const logger = new Logger('UncaughtException');
  logger.error('Uncaught Exception thrown:', error);
  process.exit(1);
});

bootstrap();