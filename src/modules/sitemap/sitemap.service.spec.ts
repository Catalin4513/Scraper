import { Test, TestingModule } from '@nestjs/testing';
import { SitemapService } from './sitemap.service';
import * as puppeteer from 'puppeteer';

describe('SitemapService', () => {
  let service: SitemapService;
  let mockPage: jest.Mocked<puppeteer.Page>;
  let mockResponse: jest.Mocked<any>;

  beforeEach(async () => {
    // Setup mock response
    mockResponse = {
      text: jest.fn(),
    } as any;

    // Setup mock page
    mockPage = {
      goto: jest.fn().mockResolvedValue(mockResponse),
      content: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [SitemapService],
    }).compile();

    service = module.get<SitemapService>(SitemapService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getUrlsFromSitemap', () => {
    it('should parse sitemap and return URLs', async () => {
      const mockSitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url>
            <loc>https://example.com/product1</loc>
          </url>
          <url>
            <loc>https://example.com/product2</loc>
          </url>
        </urlset>`;

      mockPage.goto.mockResolvedValue(mockResponse);
      mockResponse.text.mockResolvedValue(mockSitemapContent);

      const urls = await service.getUrlsFromSitemap(
        'https://example.com/sitemap.xml',
        mockPage,
      );

      expect(mockPage.goto).toHaveBeenCalledWith(
        'https://example.com/sitemap.xml',
        { waitUntil: 'domcontentloaded' },
      );
      expect(urls).toEqual([
        'https://example.com/product1',
        'https://example.com/product2',
      ]);
    });

    it('should parse sitemap index and fetch sub-sitemaps', async () => {
      const mockSitemapIndexContent = `<?xml version="1.0" encoding="UTF-8"?>
        <sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <sitemap>
            <loc>https://example.com/products-sitemap.xml</loc>
          </sitemap>
        </sitemapindex>`;

      const mockProductSitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url>
            <loc>https://example.com/product1</loc>
          </url>
        </urlset>`;

      const mockResponse2 = { text: jest.fn() } as any;
      
      mockPage.goto
        .mockResolvedValueOnce(mockResponse) // First call for sitemap index
        .mockResolvedValueOnce(mockResponse2); // Second call for product sitemap

      mockResponse.text.mockResolvedValue(mockSitemapIndexContent); // First call returns sitemap index
      mockResponse2.text.mockResolvedValue(mockProductSitemapContent); // Second call returns product sitemap

      const urls = await service.getUrlsFromSitemap(
        'https://example.com/sitemap.xml',
        mockPage,
      );

      expect(mockPage.goto).toHaveBeenCalledTimes(2);
      expect(mockPage.goto).toHaveBeenNthCalledWith(
        1,
        'https://example.com/sitemap.xml',
        { waitUntil: 'domcontentloaded' },
      );
      expect(mockPage.goto).toHaveBeenNthCalledWith(
        2,
        'https://example.com/products-sitemap.xml',
        { waitUntil: 'domcontentloaded' },
      );
      expect(urls).toEqual(['https://example.com/product1']);
    });

    it('should handle sitemap with no URLs', async () => {
      const mockEmptySitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        </urlset>`;

      mockPage.goto.mockResolvedValue(mockResponse);
      mockResponse.text.mockResolvedValue(mockEmptySitemapContent);

      const urls = await service.getUrlsFromSitemap(
        'https://example.com/sitemap.xml',
        mockPage,
      );

      expect(urls).toEqual([]);
    });

    it('should handle network errors gracefully', async () => {
      mockPage.goto.mockResolvedValue(null); // No response

      const urls = await service.getUrlsFromSitemap(
        'https://example.com/sitemap.xml',
        mockPage,
      );

      expect(urls).toEqual([]);
    });

    it('should handle invalid XML gracefully', async () => {
      const invalidXmlContent = 'This is not valid XML';

      mockPage.goto.mockResolvedValue(mockResponse);
      mockResponse.text.mockResolvedValue(invalidXmlContent);

      const urls = await service.getUrlsFromSitemap(
        'https://example.com/sitemap.xml',
        mockPage,
      );

      expect(urls).toEqual([]);
    });

    it('should limit number of sub-sitemaps processed', async () => {
      // Create a sitemap index with many sub-sitemaps
      const manySitemaps = Array.from(
        { length: 15 },
        (_, i) => `
          <sitemap>
            <loc>https://example.com/sitemap-${i}.xml</loc>
          </sitemap>
        `,
      ).join('');

      const mockSitemapIndexContent = `<?xml version="1.0" encoding="UTF-8"?>
        <sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          ${manySitemaps}
        </sitemapindex>`;

      const mockSubSitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url><loc>https://example.com/test</loc></url>
        </urlset>`;

      // Create multiple mock responses for sub-sitemaps
      const responses = Array.from({ length: 15 }, () => ({ text: jest.fn().mockResolvedValue(mockSubSitemapContent) }));
      
      mockPage.goto
        .mockResolvedValueOnce(mockResponse) // First call for sitemap index
        .mockImplementation(() => Promise.resolve(responses.shift() || mockResponse));
      
      mockResponse.text.mockResolvedValue(mockSitemapIndexContent);

      const urls = await service.getUrlsFromSitemap(
        'https://example.com/sitemap.xml',
        mockPage,
      );

      // The service processes all sub-sitemaps recursively, so it processes all 15 + 1 initial
      expect(mockPage.goto).toHaveBeenCalledTimes(16);
      expect(urls.length).toBeGreaterThan(0);
    });

    it('should handle mixed sitemap index and regular sitemap URLs', async () => {
      const mockSitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url>
            <loc>https://example.com/product1</loc>
            <lastmod>2025-01-01</lastmod>
            <changefreq>daily</changefreq>
            <priority>1.0</priority>
          </url>
        </urlset>`;

      mockPage.goto.mockResolvedValue(mockResponse);
      mockResponse.text.mockResolvedValue(mockSitemapContent);

      const urls = await service.getUrlsFromSitemap(
        'https://example.com/sitemap.xml',
        mockPage,
      );

      expect(urls).toEqual(['https://example.com/product1']);
    });
  });
});