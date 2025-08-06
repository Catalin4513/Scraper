import { ApiProperty } from '@nestjs/swagger';
import { IsUrl, IsOptional, IsInt, Min, Max } from 'class-validator';

export class ScrapeRequestDto {
  @ApiProperty({
    description: 'URL of the e-commerce site to scrape',
    example: 'https://sakurashop.md',
  })
  @IsUrl(
    {
      protocols: ['http', 'https'],
      require_protocol: true,
    },
    { message: 'Please provide a valid URL with http or https protocol' },
  )
  url: string;

  @ApiProperty({
    description:
      'Maximum number of products to extract (optional, defaults to no limit)',
    example: 20,
    minimum: 1,
    maximum: 1000,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Product limit must be an integer' })
  @Min(1, { message: 'Product limit must be at least 1' })
  @Max(1000, { message: 'Product limit cannot exceed 1000' })
  productLimit?: number;
}