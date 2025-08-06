import { SiteConfig } from '../interfaces';

export const SITE_CONFIGS: Record<string, SiteConfig> = {
  'valdimobila.md': {
    domain: 'valdimobila.md',
    selectors: {
      productContainer: '.product-item',
      productName: '.product-item-title a',
      productPrice: '.product-item-price-current',
      productImage: '.product-item-image-wrapper img',
      productLink: '.product-item-image-wrapper a',
      productDescription: '', // Not available on listing pages
    },
    productPageSelectors: {
      productName: 'h1, .product-title, [class*="title"], .page-title',
      productPrice: '.price, [class*="price"], .cost, [class*="cost"]',
      productImage:
        '.product-image img, .main-image img, .gallery img, img[src*="products"]',
      productDescription:
        '.product-description, .description, .product-info, .content p',
    },
    productPagePatterns: [
      '/bucatarie-',
      '/dulap-',
      '/masa-',
      '/scaun-',
      '/pat-',
      '/comoda-',
    ],
    skipUrls: ['/news', '/contact'],
    waitStrategy: 'networkidle2',
  },

  'sakurashop.md': {
    domain: 'sakurashop.md',
    selectors: {
      productContainer: '.product-item, .product-card',
      productName: '.product-title a, .item-name a',
      productPrice: '.price, .cost',
      productImage: '.product-image img',
      productLink: '.product-title a',
      productDescription: '.product-description',
    },
    productPageSelectors: {
      productName: 'h4.js-name-detail, .js-name-detail',
      productPrice:
        '.price, [class*="price"], span[class*="cost"], div[class*="cost"], span:contains("Lei"), div:contains("Lei"), p:contains("Lei")',
      productImage: 'img[src*="products"]',
      productDescription: '.descriere p, .descriere',
    },
    productPagePatterns: ['/product/', '/item/'],
    skipUrls: ['/news', '/contact', '/about', '/ru/'],
    waitStrategy: 'networkidle2',
  },

  'mobildor.md': {
    domain: 'mobildor.md',
    selectors: {
      productContainer: '.wd-product-loop, .wd-products-element, .product',
      productName: '.wd-product-title a, .woocommerce-loop-product__title',
      productPrice: '.price, .woocommerce-Price-amount',
      productImage: '.attachment-woocommerce_thumbnail, .wp-post-image',
      productLink: '.wd-product-title a, .woocommerce-LoopProduct-link',
      productDescription:
        '.wd-product-excerpt, .woocommerce-product-details__short-description',
    },
    productPageSelectors: {
      productName: 'h1.product_title, .product_title',
      productPrice: '.price, .woocommerce-Price-amount',
      productImage: '.woocommerce-product-gallery img, .wp-post-image',
      productDescription:
        '.woocommerce-product-details__short-description, .woocommerce-Tabs-panel, .product-description',
    },
    productPagePatterns: ['/catalog/'],
    skipUrls: ['/news', '/contact', '/about', '/cart', '/checkout'],
    waitStrategy: 'domcontentloaded',
  },
};

export function getSiteConfig(url: string): SiteConfig | null {
  try {
    const domain = new URL(url).hostname;
    const config = Object.values(SITE_CONFIGS).find((config) =>
      domain.includes(config.domain),
    );
    return config || null;
  } catch {
    return null;
  }
}

export function getSupportedDomains(): string[] {
  return Object.keys(SITE_CONFIGS);
}