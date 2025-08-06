import { ApiProperty } from '@nestjs/swagger';

export class ScraperInfoResponseDto {
  @ApiProperty({
    description: 'Service description message',
    example: 'Scraper microservice for product data extraction',
  })
  message: string;

  @ApiProperty({
    description: 'List of supported domains for scraping',
    example: ['valdimobila.md', 'sakurashop.md', 'mobildor.md'],
    type: [String],
  })
  supportedDomains: string[];

  @ApiProperty({
    description: 'Available API endpoints',
    example: {
      startScraping: 'POST /scrape',
      checkStatus: 'GET /scrape/{job_id}/status',
      downloadResults: 'GET /scrape/{job_id}/results',
    },
  })
  endpoints: {
    startScraping: string;
    checkStatus: string;
    downloadResults: string;
  };
}