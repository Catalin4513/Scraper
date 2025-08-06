import { ApiProperty } from '@nestjs/swagger';

export class JobResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the scraping job',
    example: 'uuid-v4-job-id',
  })
  job_id: string;
}

export class JobStatusResponseDto {
  @ApiProperty({
    description: 'Current status of the scraping job',
    enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
    example: 'completed',
  })
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';

  @ApiProperty({
    description: 'Job start time in ISO format',
    example: '2025-08-05T23:30:15.123Z',
  })
  startTime: string;

  @ApiProperty({
    description: 'Job end time in ISO format (if completed)',
    example: '2025-08-05T23:35:42.456Z',
    required: false,
  })
  endTime?: string;

  @ApiProperty({
    description: 'Error message if job failed',
    example: 'Error message if job failed',
    required: false,
  })
  error?: string;
}

export class CancelJobResponseDto {
  @ApiProperty({
    description: 'Success message',
    example: 'Job cancelled successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Job ID that was cancelled',
    example: 'uuid-v4-job-id',
  })
  job_id: string;

  @ApiProperty({
    description: 'Previous status before cancellation',
    enum: ['pending', 'in_progress'],
    example: 'in_progress',
  })
  previousStatus: 'pending' | 'in_progress';
}