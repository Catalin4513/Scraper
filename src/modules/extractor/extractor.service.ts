import { Injectable, Logger } from '@nestjs/common';
import * as puppeteer from 'puppeteer';
import { Product, SiteConfig } from '../common/interfaces';
import { getSiteConfig } from '../common/configs/site-configs';

@Injectable()
export class ExtractorService {
  private readonly logger = new Logger(ExtractorService.name);

  async extractProductsFromPage(
    page: puppeteer.Page,
    url: string,
    startUrl: string,
    jobId: string,
  ): Promise<Product[]> {
    const siteConfig = getSiteConfig(startUrl);

    // Skip non-essential pages based on site config
    if (siteConfig?.skipUrls?.some((skipUrl) => url.includes(skipUrl))) {
      this.logger.log(`[${jobId}] Skipping non-product page: ${url}`);
      return [];
    }

    try {
      this.logger.log(`[${jobId}] Scraping page for products: ${url}`);
      const waitStrategy = siteConfig?.waitStrategy || 'networkidle2';
      await page.goto(url, { waitUntil: waitStrategy });

      // Determine if this is a product page
      const isProductPage = this.isProductPage(url, siteConfig);
      this.logger.log(
        `[${jobId}] Page type: ${isProductPage ? 'Individual Product' : 'Product Listing'} - ${url}`,
      );

      const productsOnPage: Product[] = await page.evaluate(
      (configSelectors, productPageSelectors, currentUrl, isProductPage) => {
        const results: Product[] = [];

        if (!configSelectors) {
          return results;
        }

        const isSingleProductPage = isProductPage;

        if (isSingleProductPage && productPageSelectors) {
          // Extract single product using product page selectors
          try {
            const nameSelectors = productPageSelectors.productName.split(', ');
            let name = 'N/A';
            for (const selector of nameSelectors) {
              const nameEl = document.querySelector(selector.trim());
              if (nameEl?.textContent?.trim()) {
                name = nameEl.textContent.trim();
                break;
              }
            }

            const priceSelectors =
              productPageSelectors.productPrice.split(', ');
            let price = 'N/A';
            for (const selector of priceSelectors) {
              const trimmedSelector = selector.trim();
              let priceEl: Element | null = null;

              if (
                trimmedSelector.includes('Lei') ||
                trimmedSelector.includes('MDL') ||
                trimmedSelector.includes('contains')
              ) {
                // Look for smaller elements first, avoid large containers
                const smallElements = document.querySelectorAll(
                  'span, div:not([class*="content"]):not([class*="page"]):not([class*="container"]), p, strong, b',
                );
                for (const elem of smallElements) {
                  const text = elem.textContent?.trim();
                  if (
                    text &&
                    (text.includes('Lei') || text.includes('MDL')) &&
                    text.length < 50
                  ) {
                    priceEl = elem;
                    break;
                  }
                }
              } else {
                priceEl = document.querySelector(trimmedSelector);
              }

              if (priceEl?.textContent?.trim()) {
                const priceText = priceEl.textContent.trim();
                // Extract price pattern (number + currency)
                const priceMatch = priceText.match(/[\d,]+[\s]*(Lei|MDL)/i);
                if (priceMatch) {
                  price = priceMatch[0];
                } else {
                  price = priceText;
                }
                break;
              }
            }

            const imageSelectors =
              productPageSelectors.productImage?.split(', ') || [];
            let imageUrl = 'N/A';
            for (const selector of imageSelectors) {
              const imgEl = document.querySelector(
                selector.trim(),
              ) as HTMLImageElement;
              if (imgEl?.src) {
                imageUrl = imgEl.src;
                break;
              }
            }

            let description = '';
            if (productPageSelectors.productDescription) {
              const descSelectors =
                productPageSelectors.productDescription.split(', ');
              for (const selector of descSelectors) {
                const descEl = document.querySelector(selector.trim());
                if (descEl?.textContent?.trim()) {
                  description = descEl.textContent.trim().substring(0, 200);
                  break;
                }
              }
            }

            const productUrl = currentUrl;

            if (name !== 'N/A') {
              results.push({ name, price, description, imageUrl, productUrl });
            }
          } catch (error) {
            console.warn('Error extracting single product data:', error);
          }
        } else {
          // Extract products from listing
          const containerSelectors =
            configSelectors.productContainer.split(', ');
          let productElements: NodeListOf<Element> | null = null;

          for (const selector of containerSelectors) {
            productElements = document.querySelectorAll(selector.trim());
            if (productElements.length > 0) break;
          }

          if (!productElements || productElements.length === 0) {
            return results;
          }

          productElements.forEach((el) => {
            try {
              const nameSelectors = configSelectors.productName.split(', ');
              let name = 'N/A';
              for (const selector of nameSelectors) {
                const nameEl = el.querySelector(selector.trim());
                if (nameEl?.textContent?.trim()) {
                  name = nameEl.textContent.trim();
                  break;
                }
              }

              const linkSelectors = configSelectors.productLink?.split(', ') || [];
              let productUrl = currentUrl;
              for (const selector of linkSelectors) {
                const linkEl = el.querySelector(
                  selector.trim(),
                ) as HTMLAnchorElement;
                if (linkEl?.href) {
                  productUrl = linkEl.href;
                  break;
                }
              }

              const imageSelectors = configSelectors.productImage?.split(', ') || [];
              let imageUrl = 'N/A';
              for (const selector of imageSelectors) {
                const imgEl = el.querySelector(
                  selector.trim(),
                ) as HTMLImageElement;
                if (imgEl?.src) {
                  imageUrl = imgEl.src;
                  break;
                }
              }

              const priceSelectors = configSelectors.productPrice.split(', ');
              let price = 'N/A';
              for (const selector of priceSelectors) {
                const trimmedSelector = selector.trim();
                let priceEl: Element | null = null;

                if (
                  trimmedSelector.includes('Lei') ||
                  trimmedSelector.includes('MDL')
                ) {
                  // Look for smaller elements first, avoid large containers
                  const smallElements = el.querySelectorAll(
                    'span, div:not([class*="content"]):not([class*="page"]):not([class*="container"]), p, strong, b',
                  );
                  for (const elem of smallElements) {
                    const text = elem.textContent?.trim();
                    if (
                      text &&
                      (text.includes('Lei') || text.includes('MDL')) &&
                      text.length < 50
                    ) {
                      priceEl = elem;
                      break;
                    }
                  }
                } else {
                  priceEl = el.querySelector(trimmedSelector);
                }

                if (priceEl?.textContent?.trim()) {
                  const priceText = priceEl.textContent.trim();
                  // Extract price pattern (number + currency)
                  const priceMatch = priceText.match(/[\d,]+[\s]*(Lei|MDL)/i);
                  if (priceMatch) {
                    price = priceMatch[0];
                  } else {
                    price = priceText;
                  }
                  break;
                }
              }

              let description = '';
              if (configSelectors.productDescription) {
                const descSelectors =
                  configSelectors.productDescription.split(', ');
                for (const selector of descSelectors) {
                  const descEl = el.querySelector(selector.trim());
                  if (descEl?.textContent?.trim()) {
                    description = descEl.textContent.trim();
                    break;
                  }
                }
              }

              if (name !== 'N/A') {
                results.push({
                  name,
                  price,
                  description,
                  imageUrl,
                  productUrl,
                });
              }
            } catch (error) {
              console.warn('Error extracting product data:', error);
            }
          });
        }

        return results;
      },
      siteConfig?.selectors,
      siteConfig?.productPageSelectors,
      url,
      isProductPage,
    );

      if (productsOnPage.length > 0) {
        this.logger.log(
          `[${jobId}] Found ${productsOnPage.length} products at ${url}`,
        );
      }

      return productsOnPage;
    } catch (error) {
      this.logger.error(
        `[${jobId}] Error extracting products from ${url}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return [];
    }
  }

  private isProductPage(url: string, siteConfig: SiteConfig | null): boolean {
    if (!siteConfig?.productPagePatterns) {
      // Fallback to default pattern
      return url.includes('/product/');
    }

    return siteConfig.productPagePatterns.some((pattern) =>
      url.includes(pattern),
    );
  }
}
