import { Module } from '@nestjs/common';
import { ScraperController } from './scraper.controller';
import { ScraperService } from './scraper.service';
import { BrowserModule } from '../browser/browser.module';
import { JobModule } from '../job/job.module';
import { SitemapModule } from '../sitemap/sitemap.module';
import { ExtractorModule } from '../extractor/extractor.module';

@Module({
  imports: [BrowserModule, JobModule, SitemapModule, ExtractorModule],
  controllers: [ScraperController],
  providers: [ScraperService],
  exports: [ScraperService],
})
export class ScraperModule {}