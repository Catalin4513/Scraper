import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Res,
  HttpException,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBody, ApiResponse } from '@nestjs/swagger';
import { getSupportedDomains } from '../common/configs/site-configs';
import { RequestValidationGuard } from '../common/guards';
import {
  ScrapeRequestDto,
  JobResponseDto,
  JobStatusResponseDto,
  CancelJobResponseDto,
  ScraperInfoResponseDto,
} from '../common/dto';

@ApiTags('Scraper')
@Controller('scrape')
export class ScraperController {
  constructor(private readonly scraperService: ScraperService) {}

  @Get()
  @ApiOperation({ summary: 'Get scraper information and supported domains' })
  @ApiResponse({
    status: 200,
    description: 'Scraper information retrieved successfully',
    type: ScraperInfoResponseDto,
  })
  getScraperData(): ScraperInfoResponseDto {
    return {
      message: 'Scraper microservice for product data extraction',
      supportedDomains: getSupportedDomains(),
      endpoints: {
        startScraping: 'POST /scrape',
        checkStatus: 'GET /scrape/{job_id}/status',
        downloadResults: 'GET /scrape/{job_id}/results',
      },
    };
  }

  @Post()
  @UseGuards(RequestValidationGuard)
  @ApiOperation({ summary: 'Start a new scraping job' })
  @ApiBody({
    description: 'Scraping request parameters',
    type: ScrapeRequestDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Job created successfully',
    type: JobResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
  })
  startScraping(@Body() body: ScrapeRequestDto): JobResponseDto {
    const jobId = this.scraperService.createScrapingJob(
      body.url,
      body.productLimit,
    );
    return { job_id: jobId };
  }

  @Get(':job_id/status')
  @ApiOperation({ summary: 'Get the status of a scraping job' })
  @ApiResponse({
    status: 200,
    description: 'Job status retrieved successfully',
    type: JobStatusResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Job not found',
  })
  getStatus(@Param('job_id') jobId: string): JobStatusResponseDto {
    return this.scraperService.getJobStatus(jobId) as JobStatusResponseDto;
  }

  @Get(':job_id/results')
  getResults(@Param('job_id') jobId: string, @Res() res: Response) {
    try {
      const csvData = this.scraperService.getJobResultsAsCsv(jobId);

      // Setăm headerele pentru a forța descărcarea fișierului
      res.header('Content-Type', 'text/csv');
      res.attachment('products.csv');
      res.send(csvData);
    } catch (error: unknown) {
      // Prindem erorile specifice (ex. job not found, job not completed)
      if (error instanceof HttpException) {
        throw error;
      }
      const message =
        typeof error === 'object' && error !== null && 'message' in error
          ? (error as { message: string }).message
          : 'Job not completed';
      throw new HttpException(message, HttpStatus.PRECONDITION_FAILED); // 412 Precondition Failed e potrivit pentru "job not completed"
    }
  }

  @Delete(':job_id')
  @ApiOperation({ summary: 'Cancel/stop a running scraping job' })
  @ApiResponse({
    status: 200,
    description: 'Job cancelled successfully',
    type: CancelJobResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Job not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Job cannot be cancelled (already completed or failed)',
  })
  cancelJob(@Param('job_id') jobId: string): CancelJobResponseDto {
    try {
      const result = this.scraperService.cancelJob(jobId);
      return {
        message: 'Job cancelled successfully',
        job_id: jobId,
        previousStatus: result.previousStatus as 'pending' | 'in_progress',
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message =
        typeof error === 'object' && error !== null && 'message' in error
          ? (error as { message: string }).message
          : 'Failed to cancel job';
      throw new HttpException(message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
