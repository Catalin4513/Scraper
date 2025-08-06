import { Injectable, Logger } from '@nestjs/common';
import * as puppeteer from 'puppeteer';
import { ConfigService } from '../../config';

@Injectable()
export class BrowserService {
  private readonly logger = new Logger(BrowserService.name);

  constructor(private readonly configService: ConfigService) {}

  async createBrowser(): Promise<puppeteer.Browser> {
    try {
      const puppeteerOptions = this.configService.puppeteerOptions;
      this.logger.debug(`Launching browser with options: ${JSON.stringify(puppeteerOptions)}`);
      
      const browser = await puppeteer.launch(puppeteerOptions);
      return browser;
    } catch (error) {
      this.logger.error('Failed to launch browser:', error);
      throw error;
    }
  }

  async createPage(browser: puppeteer.Browser): Promise<puppeteer.Page> {
    try {
      const page = await browser.newPage();
      
      // Set timeout from configuration
      const timeout = this.configService.puppeteer.timeout;
      page.setDefaultTimeout(timeout);
      page.setDefaultNavigationTimeout(timeout);
      
      this.logger.debug(`Created new page with timeout: ${timeout}ms`);
      return page;
    } catch (error) {
      this.logger.error('Failed to create new page:', error);
      throw error;
    }
  }

  async closeBrowser(browser: puppeteer.Browser | null): Promise<void> {
    if (browser) {
      try {
        await browser.close();
      } catch (error) {
        this.logger.error('Failed to close browser:', error);
      }
    }
  }

  isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }
}
