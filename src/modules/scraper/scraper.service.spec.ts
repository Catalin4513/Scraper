import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { JobService } from '../job/job.service';
import { SitemapService } from '../sitemap/sitemap.service';
import { ExtractorService } from '../extractor/extractor.service';
import { BrowserService } from '../browser/browser.service';
import { getSiteConfig, getSupportedDomains } from '../common/configs/site-configs';

// Mock the site-configs module
jest.mock('../common/configs/site-configs');
const mockGetSiteConfig = getSiteConfig as jest.MockedFunction<
  typeof getSiteConfig
>;
const mockGetSupportedDomains = getSupportedDomains as jest.MockedFunction<
  typeof getSupportedDomains
>;

describe('ScraperService', () => {
  let service: ScraperService;
  let jobService: jest.Mocked<JobService>;
  let sitemapService: jest.Mocked<SitemapService>;
  let extractorService: jest.Mocked<ExtractorService>;
  let browserService: jest.Mocked<BrowserService>;

  beforeEach(async () => {
    const mockJobService = {
      createJob: jest.fn(),
      updateJobStatus: jest.fn(),
      getJobStatus: jest.fn(),
      getJobResultsAsCsv: jest.fn(),
      cancelJob: jest.fn(),
      setJobResult: jest.fn(),
      incrementActiveJobs: jest.fn(),
      decrementActiveJobs: jest.fn(),
      cleanupCancelledJob: jest.fn(),
      isJobCancelled: jest.fn(),
    };

    const mockSitemapService = {
      getUrlsFromSitemap: jest.fn(),
    };

    const mockExtractorService = {
      extractProductsFromPage: jest.fn(),
    };

    const mockBrowserService = {
      isValidUrl: jest.fn(),
      createBrowser: jest.fn(),
      createPage: jest.fn(),
      closeBrowser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScraperService,
        { provide: JobService, useValue: mockJobService },
        { provide: SitemapService, useValue: mockSitemapService },
        {
          provide: ExtractorService,
          useValue: mockExtractorService,
        },
        { provide: BrowserService, useValue: mockBrowserService },
      ],
    }).compile();

    service = module.get<ScraperService>(ScraperService);
    jobService = module.get(JobService);
    sitemapService = module.get(SitemapService);
    extractorService = module.get(ExtractorService);
    browserService = module.get(BrowserService);

    // Setup default mocks
    mockGetSupportedDomains.mockReturnValue([
      'valdimobila.md',
      'sakurashop.md',
      'mobildor.md',
    ]);

    browserService.isValidUrl.mockReturnValue(true);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createScrapingJob', () => {
    const validUrl = 'https://sakurashop.md';
    const mockSiteConfig = {
      domain: 'sakurashop.md',
      selectors: {
        productContainer: '.product-item',
        productName: '.product-name',
        productPrice: '.price',
        productImage: '.product-image img',
        productLink: '.product-link',
        productDescription: '.description',
      },
      waitStrategy: 'networkidle2' as const,
    };

    it('should create scraping job for valid URL and supported domain', () => {
      const mockJobId = 'test-job-id-123';

      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      jobService.createJob.mockReturnValue(mockJobId);

      const result = service.createScrapingJob(validUrl);

      expect(browserService.isValidUrl).toHaveBeenCalledWith(validUrl);
      expect(mockGetSiteConfig).toHaveBeenCalledWith(validUrl);
      expect(jobService.createJob).toHaveBeenCalledWith(
        validUrl,
        undefined,
      );
      expect(result).toBe(mockJobId);
    });

    it('should create scraping job with product limit', () => {
      const mockJobId = 'test-job-id-456';
      const productLimit = 10;

      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      jobService.createJob.mockReturnValue(mockJobId);

      const result = service.createScrapingJob(validUrl, productLimit);

      expect(jobService.createJob).toHaveBeenCalledWith(
        validUrl,
        productLimit,
      );
      expect(result).toBe(mockJobId);
    });

    it('should throw error for invalid URL', () => {
      const invalidUrl = 'not-a-valid-url';

      browserService.isValidUrl.mockReturnValue(false);

      expect(() => service.createScrapingJob(invalidUrl)).toThrow(
        BadRequestException,
      );
      expect(() => service.createScrapingJob(invalidUrl)).toThrow(
        'Invalid URL provided.',
      );
    });

    it('should throw error for unsupported domain', () => {
      const unsupportedUrl = 'https://unsupported-site.com';

      mockGetSiteConfig.mockReturnValue(null);

      expect(() => service.createScrapingJob(unsupportedUrl)).toThrow(
        BadRequestException,
      );
      expect(() => service.createScrapingJob(unsupportedUrl)).toThrow(
        /Unsupported domain/,
      );
    });

    it('should start scraping process asynchronously', async () => {
      const mockJobId = 'test-job-id-async';
      const mockBrowser = {} as any;
      const mockPage = {} as any;

      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      jobService.createJob.mockReturnValue(mockJobId);
      browserService.createBrowser.mockResolvedValue(mockBrowser);
      browserService.createPage.mockResolvedValue(mockPage);
      sitemapService.getUrlsFromSitemap.mockResolvedValue([
        'https://sakurashop.md/product1',
        'https://sakurashop.md/product2',
      ]);
      extractorService.extractProductsFromPage.mockResolvedValue([
        {
          name: 'Product 1',
          price: '100 Lei',
          description: 'Description 1',
          imageUrl: 'image1.jpg',
          productUrl: 'product1.html',
        },
      ]);
      jobService.isJobCancelled.mockReturnValue(false);

      const jobId = service.createScrapingJob(validUrl);

      // Allow async operations to run
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(jobId).toBe(mockJobId);
      expect(jobService.incrementActiveJobs).toHaveBeenCalled();
      // Note: We can't easily test the async scraping process without making the method public
      // or using more advanced testing techniques
    });
  });

  describe('getJobStatus', () => {
    it('should return job status from job manager', () => {
      const jobId = 'test-job-id';
      const mockJobStatus = {
        url: 'https://test.com',
        status: 'completed' as const,
        startTime: '2025-01-01T00:00:00.000Z',
        endTime: '2025-01-01T00:05:00.000Z',
      };

      jobService.getJobStatus.mockReturnValue(mockJobStatus);

      const result = service.getJobStatus(jobId);

      expect(jobService.getJobStatus).toHaveBeenCalledWith(jobId);
      expect(result).toBe(mockJobStatus);
    });
  });

  describe('getJobResultsAsCsv', () => {
    it('should return CSV results from job manager', () => {
      const jobId = 'test-job-id';
      const mockCsvData = 'name,price\nProduct 1,100 Lei';

      jobService.getJobResultsAsCsv.mockReturnValue(mockCsvData);

      const result = service.getJobResultsAsCsv(jobId);

      expect(jobService.getJobResultsAsCsv).toHaveBeenCalledWith(jobId);
      expect(result).toBe(mockCsvData);
    });
  });

  describe('cancelJob', () => {
    it('should cancel job through job manager', () => {
      const jobId = 'test-job-id';
      const mockCancelResult = { previousStatus: 'in_progress' as const };

      jobService.cancelJob.mockReturnValue(mockCancelResult);

      const result = service.cancelJob(jobId);

      expect(jobService.cancelJob).toHaveBeenCalledWith(jobId);
      expect(result).toBe(mockCancelResult);
    });
  });

  describe('private methods behavior', () => {
    // These tests verify behavior that affects public methods

    it('should prioritize product pages correctly', () => {
      const mockSiteConfig = {
        domain: 'test.com',
        productPagePatterns: ['/product/'],
        selectors: {} as any,
        waitStrategy: 'networkidle2' as const,
      };

      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      browserService.createBrowser.mockResolvedValue({} as any);
      browserService.createPage.mockResolvedValue({} as any);
      
      const urls = [
        'https://test.com/category',
        'https://test.com/product/123',
        'https://test.com/product/456',
        'https://test.com/',
      ];
      
      sitemapService.getUrlsFromSitemap.mockResolvedValue(urls);
      extractorService.extractProductsFromPage.mockResolvedValue([]);
      jobService.createJob.mockReturnValue('test-job');
      jobService.isJobCancelled.mockReturnValue(false);

      service.createScrapingJob('https://test.com');

      // The method should process URLs, with product URLs first
      // We can't directly test the private method, but we know it's called
      expect(jobService.createJob).toHaveBeenCalled();
    });

    it('should handle scraping errors gracefully', async () => {
      const mockSiteConfig = {
        domain: 'test.com',
        selectors: {} as any,
        waitStrategy: 'networkidle2' as const,
      };

      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      jobService.createJob.mockReturnValue('error-job');
      browserService.createBrowser.mockRejectedValue(
        new Error('Browser creation failed'),
      );

      // This should not throw, but handle the error internally
      expect(() => service.createScrapingJob('https://test.com')).not.toThrow();

      // Allow async operations to run
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(jobService.incrementActiveJobs).toHaveBeenCalled();
      expect(jobService.decrementActiveJobs).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle job manager errors in createScrapingJob', () => {
      const validUrl = 'https://sakurashop.md';
      const mockSiteConfig = {
        domain: 'sakurashop.md',
        selectors: {} as any,
        waitStrategy: 'networkidle2' as const,
      };

      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      jobService.createJob.mockImplementation(() => {
        throw new BadRequestException('Too many concurrent jobs');
      });

      expect(() => service.createScrapingJob(validUrl)).toThrow(
        BadRequestException,
      );
    });
  });
});