import { Module } from '@nestjs/common';
import { ExtractorService } from './extractor.service';

@Module({
  imports: [],
  providers: [ExtractorService],
  exports: [ExtractorService],
})
export class ExtractorModule {}