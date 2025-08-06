import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import * as puppeteer from 'puppeteer';
import { JobInfo, JobStatus, Product, SiteConfig } from '../common/interfaces';
import { getSiteConfig, getSupportedDomains } from '../common/configs/site-configs';
import { JobService } from '../job/job.service';
import { SitemapService } from '../sitemap/sitemap.service';
import { ExtractorService } from '../extractor/extractor.service';
import { BrowserService } from '../browser/browser.service';

@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);

  constructor(
    private readonly jobService: JobService,
    private readonly sitemapService: SitemapService,
    private readonly extractorService: ExtractorService,
    private readonly browserService: BrowserService,
  ) {}

  createScrapingJob(url: string, productLimit?: number): string {
    if (!this.browserService.isValidUrl(url)) {
      throw new BadRequestException('Invalid URL provided.');
    }

    const siteConfig = getSiteConfig(url);
    if (!siteConfig) {
      const supportedDomains = getSupportedDomains().join(', ');
      throw new BadRequestException(
        `Unsupported domain. Supported domains: ${supportedDomains}`,
      );
    }

    const jobId = this.jobService.createJob(url, productLimit);

    // Run scraping process in background
    this.runScrapingProcess(jobId, url, productLimit).catch(
      (error: unknown) => {
        let errorMessage: string;
        if (
          error &&
          typeof error === 'object' &&
          'message' in error &&
          typeof (error as { message?: unknown }).message === 'string'
        ) {
          errorMessage = (error as { message: string }).message;
        } else {
          errorMessage = String(error);
        }
        this.logger.error(`[${jobId}] Unexpected error: ${errorMessage}`);
        this.jobService.updateJobStatus(jobId, 'failed', errorMessage);
      },
    );

    return jobId;
  }

  private async runScrapingProcess(
    jobId: string,
    startUrl: string,
    productLimit?: number,
  ): Promise<void> {
    this.jobService.incrementActiveJobs();
    let browser: puppeteer.Browser | null = null;
    const visitedUrls = new Set<string>();

    try {
      this.jobService.updateJobStatus(jobId, 'in_progress');
      browser = await this.browserService.createBrowser();
      const page = await this.browserService.createPage(browser);

      const baseOrigin = new URL(startUrl).origin;
      const sitemapUrl = `${baseOrigin}/sitemap.xml`;

      this.logger.log(`[${jobId}] Fetching URLs from sitemap: ${sitemapUrl}`);
      const allUrls = await this.sitemapService.getUrlsFromSitemap(
        sitemapUrl,
        page,
      );

      this.logger.log(
        `[${jobId}] Found ${allUrls.length} total URLs from sitemap(s).`,
      );

      // Prioritize product pages - sort URLs to process product pages first
      const siteConfig = getSiteConfig(startUrl);
      const sortedUrls = this.prioritizeProductPages(allUrls, siteConfig);
      this.logger.log(
        `[${jobId}] Prioritized URLs: ${sortedUrls
          .slice(0, 10)
          .map((url) =>
            this.isProductPage(url, siteConfig) ? '[PRODUCT]' : '[LISTING]',
          )
          .join(', ')}...`,
      );

      const collectedProducts: Product[] = [];
      let totalProductsCollected = 0;
      let shouldStop = false;

      urlLoop: for (const url of sortedUrls) {
        // Check if job was cancelled
        if (this.jobService.isJobCancelled(jobId)) {
          this.logger.log(`[${jobId}] Job was cancelled. Stopping scraping.`);
          this.jobService.updateJobStatus(jobId, 'cancelled');
          break urlLoop;
        }

        // Check if we've reached the product limit
        if (productLimit && totalProductsCollected >= productLimit) {
          this.logger.log(
            `[${jobId}] Reached product limit of ${productLimit} products. Stopping scraping.`,
          );
          break urlLoop;
        }

        if (shouldStop || visitedUrls.has(url)) {
          continue;
        }
        visitedUrls.add(url);

        this.logger.log(
          `[${jobId}] Processing URL ${visitedUrls.size}/${sortedUrls.length}: ${url} (Products collected: ${totalProductsCollected}/${productLimit || 'unlimited'})`,
        );

        try {
          const productsOnPage =
            await this.extractorService.extractProductsFromPage(
              page,
              url,
              startUrl,
              jobId,
            );

          if (productsOnPage.length > 0) {
            // Apply product limit if specified
            if (productLimit) {
              const remainingSlots = productLimit - totalProductsCollected;

              if (remainingSlots <= 0) {
                this.logger.log(
                  `[${jobId}] Product limit of ${productLimit} already reached. Stopping.`,
                );
                shouldStop = true;
                break urlLoop;
              }

              const productsToAdd = productsOnPage.slice(0, remainingSlots);
              collectedProducts.push(...productsToAdd);
              totalProductsCollected += productsToAdd.length;

              if (totalProductsCollected >= productLimit) {
                this.logger.log(
                  `[${jobId}] Reached product limit of ${productLimit} products. Stopping scraping.`,
                );
                shouldStop = true;
                break urlLoop;
              }
            } else {
              collectedProducts.push(...productsOnPage);
              totalProductsCollected += productsOnPage.length;
            }
          }
        } catch (pageError) {
          this.logger.warn(
            `[${jobId}] Failed to scrape page ${url}. Error: ${
              pageError instanceof Error ? pageError.message : String(pageError)
            }`,
          );
        }
      }

      // Update job with results if not cancelled
      if (!this.jobService.isJobCancelled(jobId)) {
        this.jobService.setJobResult(jobId, collectedProducts);
        this.jobService.updateJobStatus(jobId, 'completed');
        this.logger.log(
          `[${jobId}] Scraping completed. Total products collected: ${collectedProducts.length}`,
        );
      } else {
        this.logger.log(
          `[${jobId}] Scraping cancelled. Products collected before cancellation: ${collectedProducts.length}`,
        );
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`[${jobId}] Scraping failed: ${errorMessage}`);
      this.jobService.updateJobStatus(jobId, 'failed', errorMessage);
    } finally {
      await this.browserService.closeBrowser(browser);
      this.jobService.decrementActiveJobs();
      this.jobService.cleanupCancelledJob(jobId);
    }
  }

  getJobStatus(jobId: string): JobInfo {
    return this.jobService.getJobStatus(jobId);
  }

  getJobResultsAsCsv(jobId: string): string {
    return this.jobService.getJobResultsAsCsv(jobId);
  }

  cancelJob(jobId: string): { previousStatus: JobStatus } {
    return this.jobService.cancelJob(jobId);
  }

  private prioritizeProductPages(
    urls: string[],
    siteConfig: SiteConfig | null,
  ): string[] {
    return urls.sort((a, b) => {
      const aIsProduct = this.isProductPage(a, siteConfig);
      const bIsProduct = this.isProductPage(b, siteConfig);

      // Product pages first
      if (aIsProduct && !bIsProduct) return -1;
      if (!aIsProduct && bIsProduct) return 1;

      // Among product pages, prefer longer URLs (more specific)
      if (aIsProduct && bIsProduct) {
        return b.length - a.length;
      }

      // Among category pages, prefer shorter URLs (main categories first)
      return a.length - b.length;
    });
  }

  private isProductPage(url: string, siteConfig: SiteConfig | null): boolean {
    if (!siteConfig?.productPagePatterns) {
      // Fallback: longer URLs are more likely to be product pages
      return url.split('/').length > 5;
    }

    return siteConfig.productPagePatterns.some((pattern) =>
      url.includes(pattern),
    );
  }
}
