import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import * as Papa from 'papaparse';
import { JobInfo, JobStatus, Product } from '../common/interfaces';
import { ConfigService } from '../../config';

@Injectable()
export class JobService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobService.name);
  private jobs = new Map<string, JobInfo>();
  private activeJobs = 0;
  private cancelledJobs = new Set<string>();
  private cleanupInterval: NodeJS.Timeout;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    // Start cleanup interval
    const cleanupIntervalMs = this.configService.scraper.jobCleanupIntervalMs;
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldJobs();
    }, cleanupIntervalMs);
    
    this.logger.log(`Job cleanup interval set to ${cleanupIntervalMs}ms`);
  }

  onModuleDestroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }

  createJob(url: string, productLimit?: number): string {
    const maxConcurrent = this.configService.scraper.maxConcurrentJobs;
    if (this.activeJobs >= maxConcurrent) {
      throw new BadRequestException(
        `Too many concurrent jobs (${this.activeJobs}/${maxConcurrent}). Please try again later.`,
      );
    }

    // Use default product limit from configuration if not provided
    const finalProductLimit = productLimit ?? this.configService.scraper.defaultProductLimit;
    
    // Validate productLimit
    const maxProductLimit = this.configService.scraper.maxProductLimit;
    if (finalProductLimit < 1 || finalProductLimit > maxProductLimit) {
      throw new BadRequestException(
        `Product limit must be between 1 and ${maxProductLimit}`,
      );
    }

    const jobId = uuidv4();
    this.jobs.set(jobId, {
      url,
      productLimit: finalProductLimit,
      status: 'pending',
      startTime: new Date().toISOString(),
    });

    this.logger.log(
      `Job created with ID: ${jobId} for URL: ${url} with limit: ${finalProductLimit}`,
    );

    return jobId;
  }

  updateJobStatus(jobId: string, status: JobStatus, error?: string): void {
    const job = this.jobs.get(jobId);
    if (job) {
      job.status = status;
      if (
        status === 'completed' ||
        status === 'failed' ||
        status === 'cancelled'
      ) {
        job.endTime = new Date().toISOString();
      }
      if (error) {
        job.error = error;
      }
      this.jobs.set(jobId, job);
      this.logger.log(`[${jobId}] Status updated to: ${status}`);
    }
  }

  getJobStatus(jobId: string): JobInfo {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new NotFoundException(`Job with ID '${jobId}' not found.`);
    }
    // Return job status without the potentially large result array
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { results, ...jobStatus } = job;
    return { ...jobStatus };
  }

  setJobResult(jobId: string, products: Product[]): void {
    const job = this.jobs.get(jobId);
    if (job) {
      job.results = products;
      this.jobs.set(jobId, job);
    }
  }

  getJobResultsAsCsv(jobId: string): string {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new NotFoundException(`Job with ID '${jobId}' not found.`);
    }
    if (job.status !== 'completed') {
      throw new BadRequestException(
        `Job '${jobId}' has not completed successfully. Current status: ${job.status}`,
      );
    }
    if (!job.results || job.results.length === 0) {
      return 'name,price,description,imageUrl,productUrl\n';
    }

    try {
      return Papa.unparse(job.results);
    } catch (error) {
      this.logger.error(`[${jobId}] Failed to convert results to CSV.`, error);
      throw new Error('Failed to generate CSV.');
    }
  }

  cancelJob(jobId: string): { previousStatus: JobStatus } {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new NotFoundException(`Job with ID '${jobId}' not found.`);
    }

    if (
      job.status === 'completed' ||
      job.status === 'failed' ||
      job.status === 'cancelled'
    ) {
      throw new BadRequestException(
        `Job cannot be cancelled. Current status: ${job.status}`,
      );
    }

    const previousStatus = job.status;
    this.cancelledJobs.add(jobId);

    if (job.status === 'pending') {
      this.updateJobStatus(jobId, 'cancelled');
    }

    this.logger.log(
      `[${jobId}] Job cancellation requested. Previous status: ${previousStatus}`,
    );
    return { previousStatus };
  }

  isJobCancelled(jobId: string): boolean {
    return this.cancelledJobs.has(jobId);
  }

  incrementActiveJobs(): void {
    this.activeJobs++;
  }

  decrementActiveJobs(): void {
    this.activeJobs--;
  }

  cleanupCancelledJob(jobId: string): void {
    this.cancelledJobs.delete(jobId);
  }

  private cleanupOldJobs(): void {
    const now = Date.now();
    const cutoffTime = 24 * 60 * 60 * 1000; // 24 hours
    let cleanedCount = 0;

    for (const [jobId, job] of this.jobs.entries()) {
      const jobAge = now - new Date(job.startTime).getTime();
      
      // Clean up jobs older than 24 hours that are completed, failed, or cancelled
      if (jobAge > cutoffTime && ['completed', 'failed', 'cancelled'].includes(job.status)) {
        this.jobs.delete(jobId);
        this.cancelledJobs.delete(jobId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      this.logger.log(`Cleaned up ${cleanedCount} old jobs. Active jobs: ${this.jobs.size}`);
    }
  }
}
