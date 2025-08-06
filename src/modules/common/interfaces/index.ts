export interface Product {
  name: string;
  price: string;
  description: string;
  imageUrl: string;
  productUrl: string;
}

export type JobStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';

export interface JobInfo {
  url: string;
  productLimit?: number;
  status: JobStatus;
  startTime: string;
  endTime?: string;
  error?: string;
  results?: Product[];
}

export type WaitStrategy = 'load' | 'domcontentloaded' | 'networkidle0' | 'networkidle2';

export interface SiteConfig {
  domain: string;
  selectors: {
    productContainer: string;
    productName: string;
    productPrice: string;
    productImage?: string;
    productLink?: string;
    productDescription?: string;
  };
  productPageSelectors?: {
    productName: string;
    productPrice: string;
    productImage?: string;
    productDescription?: string;
  };
  productPagePatterns?: string[];
  skipUrls?: string[];
  waitStrategy?: WaitStrategy;
}