import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { JobService } from './job.service';
import { Product } from '../common/interfaces';

describe('JobService', () => {
  let service: JobService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobService],
    }).compile();

    service = module.get<JobService>(JobService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createJob', () => {
    it('should create a job and return job ID', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      expect(jobId).toBeDefined();
      expect(typeof jobId).toBe('string');
      expect(jobId.length).toBeGreaterThan(0);
    });

    it('should create a job with product limit', () => {
      const url = 'https://sakurashop.md';
      const productLimit = 10;
      const jobId = service.createJob(url, productLimit);

      expect(jobId).toBeDefined();
    });

    it('should throw error for invalid product limit (too low)', () => {
      const url = 'https://sakurashop.md';
      const productLimit = 0;

      expect(() => service.createJob(url, productLimit)).toThrow(
        BadRequestException,
      );
    });

    it('should throw error for invalid product limit (too high)', () => {
      const url = 'https://sakurashop.md';
      const productLimit = 1001;

      expect(() => service.createJob(url, productLimit)).toThrow(
        BadRequestException,
      );
    });

    it('should throw error when max concurrent jobs reached', () => {
      const url = 'https://sakurashop.md';

      // Create max concurrent jobs (5)
      for (let i = 0; i < 5; i++) {
        service.incrementActiveJobs();
      }

      expect(() => service.createJob(url)).toThrow(BadRequestException);
    });
  });

  describe('updateJobStatus', () => {
    it('should update job status', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      service.updateJobStatus(jobId, 'in_progress');
      const job = service.getJobStatus(jobId);

      expect(job.status).toBe('in_progress');
    });

    it('should set endTime when job completes', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      service.updateJobStatus(jobId, 'completed');
      const job = service.getJobStatus(jobId);

      expect(job.status).toBe('completed');
      expect(job.endTime).toBeDefined();
    });

    it('should set error message when job fails', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);
      const errorMessage = 'Test error';

      service.updateJobStatus(jobId, 'failed', errorMessage);
      const job = service.getJobStatus(jobId);

      expect(job.status).toBe('failed');
      expect(job.error).toBe(errorMessage);
      expect(job.endTime).toBeDefined();
    });
  });

  describe('getJobStatus', () => {
    it('should return job status', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      const job = service.getJobStatus(jobId);

      expect(job).toBeDefined();
      expect(job.status).toBe('pending');
      expect(job.startTime).toBeDefined();
    });

    it('should throw error for non-existent job', () => {
      const nonExistentJobId = 'non-existent-job-id';

      expect(() => service.getJobStatus(nonExistentJobId)).toThrow(
        NotFoundException,
      );
    });

    it('should not return result in job status', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);
      const products: Product[] = [
        {
          name: 'Test Product',
          price: '100 Lei',
          description: 'Test Description',
          imageUrl: 'https://test.com/image.jpg',
          productUrl: 'https://test.com/product',
        },
      ];

      service.setJobResult(jobId, products);
      const job = service.getJobStatus(jobId);

      expect(job).toBeDefined();
      expect('result' in job).toBe(false);
    });
  });

  describe('setJobResult', () => {
    it('should set job result', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);
      const products: Product[] = [
        {
          name: 'Test Product',
          price: '100 Lei',
          description: 'Test Description',
          imageUrl: 'https://test.com/image.jpg',
          productUrl: 'https://test.com/product',
        },
      ];

      service.setJobResult(jobId, products);
      // We can't directly test this without accessing private members
      // but we can test it through getJobResultsAsCsv after setting status to completed
      service.updateJobStatus(jobId, 'completed');

      expect(() => service.getJobResultsAsCsv(jobId)).not.toThrow();
    });
  });

  describe('getJobResultsAsCsv', () => {
    it('should return CSV for completed job with results', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);
      const products: Product[] = [
        {
          name: 'Test Product',
          price: '100 Lei',
          description: 'Test Description',
          imageUrl: 'https://test.com/image.jpg',
          productUrl: 'https://test.com/product',
        },
      ];

      service.setJobResult(jobId, products);
      service.updateJobStatus(jobId, 'completed');

      const csv = service.getJobResultsAsCsv(jobId);

      expect(csv).toContain('name,price,description,imageUrl,productUrl');
      expect(csv).toContain('Test Product');
      expect(csv).toContain('100 Lei');
    });

    it('should return empty CSV for completed job with no results', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      service.updateJobStatus(jobId, 'completed');

      const csv = service.getJobResultsAsCsv(jobId);

      expect(csv).toBe('name,price,description,imageUrl,productUrl\n');
    });

    it('should throw error for non-existent job', () => {
      const nonExistentJobId = 'non-existent-job-id';

      expect(() => service.getJobResultsAsCsv(nonExistentJobId)).toThrow(
        NotFoundException,
      );
    });

    it('should throw error for non-completed job', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      expect(() => service.getJobResultsAsCsv(jobId)).toThrow(
        BadRequestException,
      );
    });
  });

  describe('cancelJob', () => {
    it('should cancel pending job', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      const result = service.cancelJob(jobId);

      expect(result.previousStatus).toBe('pending');

      const job = service.getJobStatus(jobId);
      expect(job.status).toBe('cancelled');
      expect(job.endTime).toBeDefined();
    });

    it('should cancel in_progress job', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);
      service.updateJobStatus(jobId, 'in_progress');

      const result = service.cancelJob(jobId);

      expect(result.previousStatus).toBe('in_progress');
      expect(service.isJobCancelled(jobId)).toBe(true);
    });

    it('should throw error when cancelling completed job', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);
      service.updateJobStatus(jobId, 'completed');

      expect(() => service.cancelJob(jobId)).toThrow(BadRequestException);
    });

    it('should throw error when cancelling failed job', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);
      service.updateJobStatus(jobId, 'failed');

      expect(() => service.cancelJob(jobId)).toThrow(BadRequestException);
    });

    it('should throw error for non-existent job', () => {
      const nonExistentJobId = 'non-existent-job-id';

      expect(() => service.cancelJob(nonExistentJobId)).toThrow(
        NotFoundException,
      );
    });
  });

  describe('active jobs management', () => {
    it('should increment and decrement active jobs', () => {
      service.incrementActiveJobs();
      service.incrementActiveJobs();

      // We can't directly test the private activeJobs counter,
      // but we can test its behavior through createJob
      service.decrementActiveJobs();
      service.decrementActiveJobs();

      // Should be able to create job after decrementing
      const url = 'https://sakurashop.md';
      expect(() => service.createJob(url)).not.toThrow();
    });

    it('should cleanup cancelled job', () => {
      const url = 'https://sakurashop.md';
      const jobId = service.createJob(url);

      service.cancelJob(jobId);
      expect(service.isJobCancelled(jobId)).toBe(true);

      service.cleanupCancelledJob(jobId);
      expect(service.isJobCancelled(jobId)).toBe(false);
    });
  });
});