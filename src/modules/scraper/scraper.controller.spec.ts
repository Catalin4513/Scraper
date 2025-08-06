import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ScraperController } from './scraper.controller';
import { ScraperService } from './scraper.service';
import { getSupportedDomains } from '../common/configs/site-configs';
import {
  ScrapeRequestDto,
  JobResponseDto,
  JobStatusResponseDto,
  CancelJobResponseDto,
  ScraperInfoResponseDto,
} from '../common/dto';

// Mock the site-configs module
jest.mock('../common/configs/site-configs');
const mockGetSupportedDomains = getSupportedDomains as jest.MockedFunction<
  typeof getSupportedDomains
>;

describe('ScraperController', () => {
  let controller: ScraperController;
  let scraperService: jest.Mocked<ScraperService>;

  beforeEach(async () => {
    const mockScraperService = {
      createScrapingJob: jest.fn(),
      getJobStatus: jest.fn(),
      getJobResultsAsCsv: jest.fn(),
      cancelJob: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ScraperController],
      providers: [
        {
          provide: ScraperService,
          useValue: mockScraperService,
        },
      ],
    }).compile();

    controller = module.get<ScraperController>(ScraperController);
    scraperService = module.get(ScraperService);

    // Setup mock for getSupportedDomains
    mockGetSupportedDomains.mockReturnValue([
      'valdimobila.md',
      'sakurashop.md',
      'mobildor.md',
    ]);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getScraperData', () => {
    it('should return scraper information', () => {
      const result: ScraperInfoResponseDto = controller.getScraperData();

      expect(result).toEqual({
        message: 'Scraper microservice for product data extraction',
        supportedDomains: ['valdimobila.md', 'sakurashop.md', 'mobildor.md'],
        endpoints: {
          startScraping: 'POST /scrape',
          checkStatus: 'GET /scrape/{job_id}/status',
          downloadResults: 'GET /scrape/{job_id}/results',
        },
      });
      expect(mockGetSupportedDomains).toHaveBeenCalled();
    });
  });

  describe('startScraping', () => {
    it('should create scraping job and return job ID', () => {
      const requestDto: ScrapeRequestDto = {
        url: 'https://sakurashop.md',
        productLimit: 10,
      };
      const mockJobId = 'test-job-id-123';

      scraperService.createScrapingJob.mockReturnValue(mockJobId);

      const result: JobResponseDto = controller.startScraping(requestDto);

      expect(scraperService.createScrapingJob).toHaveBeenCalledWith(
        'https://sakurashop.md',
        10,
      );
      expect(result).toEqual({ job_id: mockJobId });
    });

    it('should create scraping job without product limit', () => {
      const requestDto: ScrapeRequestDto = {
        url: 'https://sakurashop.md',
      };
      const mockJobId = 'test-job-id-456';

      scraperService.createScrapingJob.mockReturnValue(mockJobId);

      const result: JobResponseDto = controller.startScraping(requestDto);

      expect(scraperService.createScrapingJob).toHaveBeenCalledWith(
        'https://sakurashop.md',
        undefined,
      );
      expect(result).toEqual({ job_id: mockJobId });
    });

    it('should propagate service errors', () => {
      const requestDto: ScrapeRequestDto = {
        url: 'https://invalid-site.com',
      };

      scraperService.createScrapingJob.mockImplementation(() => {
        throw new HttpException('Unsupported domain', HttpStatus.BAD_REQUEST);
      });

      expect(() => controller.startScraping(requestDto)).toThrow(
        HttpException,
      );
    });
  });

  describe('getStatus', () => {
    it('should return job status', () => {
      const jobId = 'test-job-id-123';
      const mockJobStatus = {
        url: 'https://test.com',
        status: 'completed' as const,
        startTime: '2025-01-01T00:00:00.000Z',
        endTime: '2025-01-01T00:05:00.000Z',
      };

      scraperService.getJobStatus.mockReturnValue(mockJobStatus);

      const result: JobStatusResponseDto = controller.getStatus(jobId);

      expect(scraperService.getJobStatus).toHaveBeenCalledWith(jobId);
      expect(result).toEqual(mockJobStatus);
    });

    it('should return job status with error', () => {
      const jobId = 'test-job-id-failed';
      const mockJobStatus = {
        url: 'https://test.com',
        status: 'failed' as const,
        startTime: '2025-01-01T00:00:00.000Z',
        endTime: '2025-01-01T00:02:00.000Z',
        error: 'Network error occurred',
      };

      scraperService.getJobStatus.mockReturnValue(mockJobStatus);

      const result: JobStatusResponseDto = controller.getStatus(jobId);

      expect(result).toEqual(mockJobStatus);
    });

    it('should propagate not found errors', () => {
      const jobId = 'non-existent-job-id';

      scraperService.getJobStatus.mockImplementation(() => {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      });

      expect(() => controller.getStatus(jobId)).toThrow(HttpException);
    });
  });

  describe('getResults', () => {
    let mockResponse: jest.Mocked<Response>;

    beforeEach(() => {
      mockResponse = {
        header: jest.fn().mockReturnThis(),
        attachment: jest.fn().mockReturnThis(),
        send: jest.fn().mockReturnThis(),
      } as any;
    });

    it('should return CSV results for completed job', () => {
      const jobId = 'test-job-id-123';
      const mockCsvData =
        'name,price,description,imageUrl,productUrl\nProduct 1,100 Lei,Description,image.jpg,product1.html';

      scraperService.getJobResultsAsCsv.mockReturnValue(mockCsvData);

      controller.getResults(jobId, mockResponse);

      expect(scraperService.getJobResultsAsCsv).toHaveBeenCalledWith(jobId);
      expect(mockResponse.header).toHaveBeenCalledWith(
        'Content-Type',
        'text/csv',
      );
      expect(mockResponse.attachment).toHaveBeenCalledWith('products.csv');
      expect(mockResponse.send).toHaveBeenCalledWith(mockCsvData);
    });

    it('should handle job not found error', () => {
      const jobId = 'non-existent-job-id';

      scraperService.getJobResultsAsCsv.mockImplementation(() => {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      });

      expect(() => controller.getResults(jobId, mockResponse)).toThrow(
        HttpException,
      );
      expect(mockResponse.send).not.toHaveBeenCalled();
    });

    it('should handle job not completed error', () => {
      const jobId = 'pending-job-id';

      scraperService.getJobResultsAsCsv.mockImplementation(() => {
        throw new HttpException(
          'Job not completed',
          HttpStatus.PRECONDITION_FAILED,
        );
      });

      expect(() => controller.getResults(jobId, mockResponse)).toThrow(
        HttpException,
      );
    });

    it('should handle generic service errors', () => {
      const jobId = 'error-job-id';

      scraperService.getJobResultsAsCsv.mockImplementation(() => {
        throw new Error('Generic error');
      });

      expect(() => controller.getResults(jobId, mockResponse)).toThrow(
        HttpException,
      );
    });

    it('should handle string error messages', () => {
      const jobId = 'string-error-job-id';

      scraperService.getJobResultsAsCsv.mockImplementation(() => {
        throw new Error('String error message');
      });

      try {
        controller.getResults(jobId, mockResponse);
      } catch (error) {
        expect(error).toBeInstanceOf(HttpException);
        expect((error as HttpException).message).toBe('String error message');
        expect((error as HttpException).getStatus()).toBe(
          HttpStatus.PRECONDITION_FAILED,
        );
      }
    });

    it('should handle non-Error objects', () => {
      const jobId = 'object-error-job-id';

      scraperService.getJobResultsAsCsv.mockImplementation(() => {
        throw { message: 'Object error message' };
      });

      try {
        controller.getResults(jobId, mockResponse);
      } catch (error) {
        expect(error).toBeInstanceOf(HttpException);
        expect((error as HttpException).message).toBe('Object error message');
      }
    });
  });

  describe('cancelJob', () => {
    it('should cancel job successfully', () => {
      const jobId = 'test-job-id-123';
      const mockCancelResult = {
        previousStatus: 'in_progress' as const,
      };

      scraperService.cancelJob.mockReturnValue(mockCancelResult);

      const result: CancelJobResponseDto = controller.cancelJob(jobId);

      expect(scraperService.cancelJob).toHaveBeenCalledWith(jobId);
      expect(result).toEqual({
        message: 'Job cancelled successfully',
        job_id: jobId,
        previousStatus: 'in_progress',
      });
    });

    it('should cancel pending job', () => {
      const jobId = 'pending-job-id';
      const mockCancelResult = {
        previousStatus: 'pending' as const,
      };

      scraperService.cancelJob.mockReturnValue(mockCancelResult);

      const result: CancelJobResponseDto = controller.cancelJob(jobId);

      expect(result).toEqual({
        message: 'Job cancelled successfully',
        job_id: jobId,
        previousStatus: 'pending',
      });
    });

    it('should handle job not found error', () => {
      const jobId = 'non-existent-job-id';

      scraperService.cancelJob.mockImplementation(() => {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      });

      expect(() => controller.cancelJob(jobId)).toThrow(HttpException);
    });

    it('should handle job cannot be cancelled error', () => {
      const jobId = 'completed-job-id';

      scraperService.cancelJob.mockImplementation(() => {
        throw new HttpException(
          'Job cannot be cancelled',
          HttpStatus.BAD_REQUEST,
        );
      });

      expect(() => controller.cancelJob(jobId)).toThrow(HttpException);
    });

    it('should handle generic service errors', () => {
      const jobId = 'error-job-id';

      scraperService.cancelJob.mockImplementation(() => {
        throw new Error('Generic error');
      });

      try {
        controller.cancelJob(jobId);
      } catch (error) {
        expect(error).toBeInstanceOf(HttpException);
        expect((error as HttpException).message).toBe('Generic error');
        expect((error as HttpException).getStatus()).toBe(
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    });

    it('should handle non-Error objects in cancel', () => {
      const jobId = 'object-error-job-id';

      scraperService.cancelJob.mockImplementation(() => {
        throw { message: 'Object error in cancel' };
      });

      try {
        controller.cancelJob(jobId);
      } catch (error) {
        expect(error).toBeInstanceOf(HttpException);
        expect((error as HttpException).message).toBe('Object error in cancel');
      }
    });

    it('should handle unknown error types in cancel', () => {
      const jobId = 'unknown-error-job-id';

      scraperService.cancelJob.mockImplementation(() => {
        throw 'Unknown error type';
      });

      try {
        controller.cancelJob(jobId);
      } catch (error) {
        expect(error).toBeInstanceOf(HttpException);
        expect((error as HttpException).message).toBe('Failed to cancel job');
      }
    });
  });
});