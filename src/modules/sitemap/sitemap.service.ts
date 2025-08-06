import { Injectable, Logger } from '@nestjs/common';
import { XMLParser } from 'fast-xml-parser';
import * as puppeteer from 'puppeteer';

@Injectable()
export class SitemapService {
  private readonly logger = new Logger(SitemapService.name);

  async getUrlsFromSitemap(
    sitemapUrl: string,
    page: puppeteer.Page,
    processedSitemaps = new Set<string>(),
  ): Promise<string[]> {
    if (processedSitemaps.has(sitemapUrl)) {
      return [];
    }
    processedSitemaps.add(sitemapUrl);

    try {
      const response = await page.goto(sitemapUrl, {
        waitUntil: 'domcontentloaded',
      });

      if (!response) {
        this.logger.error(`[Sitemap] No response received for ${sitemapUrl}`);
        return [];
      }

      const content = await response.text();
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '',
      });

      const sitemap = parser.parse(content) as {
        sitemapindex?: {
          sitemap: { loc: string }[] | { loc: string };
        };
        urlset?: {
          url: { loc: string }[] | { loc: string };
        };
      };

      const urls: string[] = [];

      // Handle sitemap index files
      if (sitemap.sitemapindex?.sitemap) {
        this.logger.log(
          `[Sitemap] Found sitemap index at ${sitemapUrl}. Parsing sub-sitemaps...`,
        );
        const sitemapLinks = Array.isArray(sitemap.sitemapindex.sitemap)
          ? sitemap.sitemapindex.sitemap.map((s) => s.loc.trim())
          : [sitemap.sitemapindex.sitemap.loc.trim()];

        for (const link of sitemapLinks) {
          if (typeof link === 'string') {
            const nestedUrls = await this.getUrlsFromSitemap(
              link,
              page,
              processedSitemaps,
            );
            urls.push(...nestedUrls);
          }
        }
      } else if (sitemap.urlset?.url) {
        // Handle regular sitemap with URLs
        const pageUrls = Array.isArray(sitemap.urlset.url)
          ? sitemap.urlset.url.map((u) => u.loc)
          : [sitemap.urlset.url.loc];
        urls.push(...pageUrls);
      }

      return [...new Set(urls)]; // Return only unique URLs
    } catch (error) {
      this.logger.error(
        `[Sitemap] Failed to fetch or parse sitemap at ${sitemapUrl}. Error: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return [];
    }
  }
}
