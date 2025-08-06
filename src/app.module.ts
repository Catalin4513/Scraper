import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ScraperModule } from './modules/scraper/scraper.module';
import { CommonModule } from './modules/common/common.module';
import { ConfigModule, ConfigService } from './config';
import { RequestLoggerMiddleware } from './modules/common/middleware';
import {
  LoggingInterceptor,
  TimeoutInterceptor,
  TransformInterceptor,
} from './modules/common/interceptors';
import { HttpExceptionFilter } from './modules/common/filters';
import { RateLimitGuard } from './modules/common/guards';
import { CustomValidationPipe } from './modules/common/pipes';

@Module({
  imports: [
    ConfigModule,
    CommonModule,
    ScraperModule,
  ],
  controllers: [],
  providers: [
    // Global exception filter
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    // Global interceptors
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
    // Global guards  
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
    // Global pipes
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
      .forRoutes('*'); // Apply to all routes
  }
}