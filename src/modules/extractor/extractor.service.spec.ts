import { Test, TestingModule } from '@nestjs/testing';
import { ExtractorService } from './extractor.service';
import { getSiteConfig } from '../common/configs/site-configs';
import * as puppeteer from 'puppeteer';

// Mock the site-configs module
jest.mock('../common/configs/site-configs');
const mockGetSiteConfig = getSiteConfig as jest.MockedFunction<
  typeof getSiteConfig
>;

describe('ExtractorService', () => {
  let service: ExtractorService;
  let mockPage: jest.Mocked<puppeteer.Page>;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Setup mock page
    mockPage = {
      goto: jest.fn(),
      evaluate: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [ExtractorService],
    }).compile();

    service = module.get<ExtractorService>(ExtractorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('extractProductsFromPage', () => {
    const mockSiteConfig = {
      domain: 'test.com',
      selectors: {
        productContainer: '.product-item',
        productName: '.product-name',
        productPrice: '.price',
        productImage: '.product-image img',
        productLink: '.product-link',
        productDescription: '.description',
      },
      productPageSelectors: {
        productName: 'h1.product-title',
        productPrice: '.price',
        productImage: '.main-image img',
        productDescription: '.product-description',
      },
      productPagePatterns: ['/product/'],
      waitStrategy: 'networkidle2' as const,
    };

    it('should skip URLs in skipUrls', async () => {
      const configWithSkipUrls = {
        ...mockSiteConfig,
        skipUrls: ['/news', '/contact'],
      };
      mockGetSiteConfig.mockReturnValue(configWithSkipUrls);

      const products = await service.extractProductsFromPage(
        mockPage,
        'https://test.com/news',
        'https://test.com',
        'test-job-id',
      );

      expect(products).toEqual([]);
      expect(mockPage.goto).not.toHaveBeenCalled();
    });

    it('should extract products from listing page', async () => {
      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      mockPage.goto.mockResolvedValue(null as any);

      const mockProducts = [
        {
          name: 'Test Product 1',
          price: '100 Lei',
          description: 'Test Description 1',
          imageUrl: 'https://test.com/image1.jpg',
          productUrl: 'https://test.com/product1',
        },
        {
          name: 'Test Product 2',
          price: '200 Lei',
          description: 'Test Description 2',
          imageUrl: 'https://test.com/image2.jpg',
          productUrl: 'https://test.com/product2',
        },
      ];

      mockPage.evaluate.mockResolvedValue(mockProducts);

      const products = await service.extractProductsFromPage(
        mockPage,
        'https://test.com/category',
        'https://test.com',
        'test-job-id',
      );

      expect(mockPage.goto).toHaveBeenCalledWith(
        'https://test.com/category',
        { waitUntil: 'networkidle2' },
      );
      expect(products).toEqual(mockProducts);
    });

    it('should extract single product from product page', async () => {
      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      mockPage.goto.mockResolvedValue(null as any);

      const mockProduct = [
        {
          name: 'Single Product',
          price: '500 Lei',
          description: 'Single Product Description',
          imageUrl: 'https://test.com/single-image.jpg',
          productUrl: 'https://test.com/product/single',
        },
      ];

      mockPage.evaluate.mockResolvedValue(mockProduct);

      const products = await service.extractProductsFromPage(
        mockPage,
        'https://test.com/product/single',
        'https://test.com',
        'test-job-id',
      );

      expect(products).toEqual(mockProduct);
    });

    it('should use custom wait strategy when specified', async () => {
      const configWithCustomWait = {
        ...mockSiteConfig,
        waitStrategy: 'domcontentloaded' as const,
      };
      mockGetSiteConfig.mockReturnValue(configWithCustomWait);
      mockPage.goto.mockResolvedValue(null as any);
      mockPage.evaluate.mockResolvedValue([]);

      await service.extractProductsFromPage(
        mockPage,
        'https://test.com/category',
        'https://test.com',
        'test-job-id',
      );

      expect(mockPage.goto).toHaveBeenCalledWith(
        'https://test.com/category',
        { waitUntil: 'domcontentloaded' },
      );
    });

    it('should return empty array when no site config found', async () => {
      mockGetSiteConfig.mockReturnValue(null);
      mockPage.goto.mockResolvedValue(null as any);
      mockPage.evaluate.mockResolvedValue([]);

      const products = await service.extractProductsFromPage(
        mockPage,
        'https://unknown.com/page',
        'https://unknown.com',
        'test-job-id',
      );

      expect(products).toEqual([]);
    });

    it('should handle page navigation errors', async () => {
      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      mockPage.goto.mockRejectedValue(new Error('Navigation failed'));

      const products = await service.extractProductsFromPage(
        mockPage,
        'https://test.com/category',
        'https://test.com',
        'test-job-id',
      );

      expect(products).toEqual([]);
    });

    it('should handle evaluation errors', async () => {
      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      mockPage.goto.mockResolvedValue(null as any);
      mockPage.evaluate.mockRejectedValue(new Error('Evaluation failed'));

      const products = await service.extractProductsFromPage(
        mockPage,
        'https://test.com/category',
        'https://test.com',
        'test-job-id',
      );

      expect(products).toEqual([]);
    });

    it('should correctly identify product pages based on patterns', async () => {
      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      mockPage.goto.mockResolvedValue(null as any);
      mockPage.evaluate.mockResolvedValue([]);

      // Test product page
      await service.extractProductsFromPage(
        mockPage,
        'https://test.com/product/123',
        'https://test.com',
        'test-job-id',
      );

      // The page.evaluate should be called with isProductPage = true
      const evaluateCall = mockPage.evaluate.mock.calls[0];
      const isProductPageArg = evaluateCall[4]; // 5th argument
      expect(isProductPageArg).toBe(true);

      mockPage.evaluate.mockClear();

      // Test category page
      await service.extractProductsFromPage(
        mockPage,
        'https://test.com/category/electronics',
        'https://test.com',
        'test-job-id',
      );

      const evaluateCall2 = mockPage.evaluate.mock.calls[0];
      const isProductPageArg2 = evaluateCall2[4]; // 5th argument
      expect(isProductPageArg2).toBe(false);
    });

    it('should handle site config without product page patterns', async () => {
      const configWithoutPatterns = {
        ...mockSiteConfig,
        productPagePatterns: undefined,
      };
      mockGetSiteConfig.mockReturnValue(configWithoutPatterns);
      mockPage.goto.mockResolvedValue(null as any);
      mockPage.evaluate.mockResolvedValue([]);

      // URL with many path segments should be considered a product page
      await service.extractProductsFromPage(
        mockPage,
        'https://test.com/very/long/path/to/product/page',
        'https://test.com',
        'test-job-id',
      );

      const evaluateCall = mockPage.evaluate.mock.calls[0];
      const isProductPageArg = evaluateCall[4]; // 5th argument
      expect(isProductPageArg).toBe(true);

      mockPage.evaluate.mockClear();

      // Short URL should be considered a category page
      await service.extractProductsFromPage(
        mockPage,
        'https://test.com/category',
        'https://test.com',
        'test-job-id',
      );

      const evaluateCall2 = mockPage.evaluate.mock.calls[0];
      const isProductPageArg2 = evaluateCall2[4]; // 5th argument
      expect(isProductPageArg2).toBe(false);
    });

    it('should pass correct parameters to page.evaluate', async () => {
      mockGetSiteConfig.mockReturnValue(mockSiteConfig);
      mockPage.goto.mockResolvedValue(null as any);
      mockPage.evaluate.mockResolvedValue([]);

      await service.extractProductsFromPage(
        mockPage,
        'https://test.com/category',
        'https://test.com',
        'test-job-id',
      );

      expect(mockPage.evaluate).toHaveBeenCalledWith(
        expect.any(Function),
        mockSiteConfig.selectors,
        mockSiteConfig.productPageSelectors,
        'https://test.com/category',
        false, // isProductPage
      );
    });
  });
});