# 🕷️ Web Scraper Microservice

<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" />
</p>

<p align="center">A robust, production-ready web scraping microservice built with <strong>NestJS</strong>, <strong>TypeScript</strong>, and <strong>Puppeteer</strong>.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-green.svg" alt="Node.js Version" />
  <img src="https://img.shields.io/badge/TypeScript-5.0+-blue.svg" alt="TypeScript Version" />
  <img src="https://img.shields.io/badge/NestJS-11+-red.svg" alt="NestJS Version" />
  <img src="https://img.shields.io/badge/Docker-Ready-blue.svg" alt="Docker Ready" />
  <img src="https://img.shields.io/badge/Tests-105%20Passing-green.svg" alt="Tests Passing" />
</p>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Quick Start](#-quick-start)
- [Configuration](#-configuration)
- [API Documentation](#-api-documentation)
- [Docker Deployment](#-docker-deployment)
- [Development](#-development)
- [Testing](#-testing)
- [Production](#-production)
- [Troubleshooting](#-troubleshooting)
- [Contributing](#-contributing)

---

## 🌟 Overview

This microservice provides a comprehensive web scraping solution with advanced features including:

- **Concurrent Job Processing**: Handle multiple scraping jobs simultaneously
- **Product Data Extraction**: Specialized in e-commerce product scraping
- **Rate Limiting & Security**: Built-in protection against abuse
- **CSV Export**: Download scraped data in CSV format
- **Real-time Job Tracking**: Monitor scraping progress with detailed status
- **Containerized Deployment**: Docker-ready with production optimizations
- **Comprehensive Logging**: Request tracking and performance monitoring
- **Configuration Management**: Environment-based settings with validation

### Supported E-commerce Sites
- **valdimobila.md** - Furniture and home products
- **sakurashop.md** - General e-commerce platform  
- **mobildor.md** - Mobile devices and electronics

---

## ✨ Features

### 🛡️ Production-Ready Components
- **Rate Limiting**: Configurable request limits per IP
- **Request Validation**: Domain whitelist and input sanitization
- **Error Handling**: Comprehensive exception management
- **Health Checks**: Docker-compatible health monitoring
- **Logging**: Structured logging with request tracking
- **Timeout Management**: Configurable request timeouts

### 🔧 Configuration Management
- **Environment-based Configuration**: Separate settings for dev/test/prod
- **Schema Validation**: Joi-based configuration validation
- **Type Safety**: Full TypeScript configuration interfaces
- **Hot Reloading**: Development-friendly configuration updates

### 📊 Monitoring & Observability
- **Request Logging**: Detailed request/response tracking
- **Performance Monitoring**: Response time and resource usage
- **Job Management**: Automatic cleanup and status tracking
- **Health Endpoints**: Application health monitoring

---

## 🏗️ Architecture

```
src/
├── config/                    # Configuration management
│   ├── configuration.ts       # Schema & validation
│   ├── config.service.ts      # Typed configuration service
│   └── config.module.ts       # Global configuration module
├── modules/
│   ├── common/               # Shared components
│   │   ├── guards/           # Rate limiting, validation
│   │   ├── interceptors/     # Logging, timeout, transform
│   │   ├── filters/          # Exception handling
│   │   ├── pipes/            # Input validation
│   │   ├── middleware/       # Request logging
│   │   └── dto/              # Data transfer objects
│   ├── browser/              # Puppeteer browser management
│   ├── job/                  # Job queue and management
│   ├── sitemap/              # Sitemap processing
│   ├── extractor/            # Product data extraction
│   └── scraper/              # Main scraper orchestration
└── main.ts                   # Application bootstrap
```

### Design Patterns Used
- **Modular Architecture**: Clear separation of concerns
- **Dependency Injection**: NestJS IoC container
- **Observer Pattern**: Job status notifications
- **Factory Pattern**: Browser instance creation
- **Strategy Pattern**: Site-specific extraction strategies

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+ 
- **npm** or **yarn**
- **Docker** (optional, for containerized deployment)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd scraper-microservice

# Install dependencies
npm install

# Set up environment configuration
cp .env.example .env.development
```

### Start Development Server

```bash
# Start in development mode with hot reload
npm run start:dev

# The application will be available at:
# API: http://localhost:3000/api
# Swagger Documentation: http://localhost:3000/docs
# Health Check: http://localhost:3000/api/health
```

### Basic Usage

```bash
# 1. Start a scraping job
curl -X POST http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://valdimobila.md/category/living",
    "productLimit": 10
  }'

# Response: {"job_id": "uuid-here"}

# 2. Check job status
curl http://localhost:3000/api/scrape/{job_id}/status

# 3. Download results (when completed)
curl http://localhost:3000/api/scrape/{job_id}/results > products.csv
```

---

## ⚙️ Configuration

### Environment Files

The application uses environment-specific configuration files:

```bash
.env.development    # Development settings
.env.production     # Production settings  
.env.test          # Test settings
.env.local         # Local overrides (not committed)
```

### Key Configuration Options

```bash
# Application Settings
NODE_ENV=development
PORT=3000
CORS_ENABLED=true
GLOBAL_PREFIX=api

# Scraper Limits
MAX_CONCURRENT_JOBS=5
DEFAULT_PRODUCT_LIMIT=50
MAX_PRODUCT_LIMIT=1000
REQUEST_TIMEOUT_MS=30000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100

# Browser Configuration
PUPPETEER_HEADLESS=true
PUPPETEER_TIMEOUT=30000
PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

# Logging
LOG_LEVEL=info
LOG_ENABLE_FILE=false

# Redis (Optional)
REDIS_ENABLED=false
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Configuration Validation

The application validates all configuration on startup:

```bash
# View configuration summary
npm run start:dev

# Output:
=== Configuration Summary ===
Environment: development
Port: 3000
Max Concurrent Jobs: 5
Rate Limit: 100 req/60000ms
=============================
```

---

## 📖 API Documentation

### Interactive Documentation
Visit **http://localhost:3000/docs** when the application is running to access the interactive Swagger documentation.

### API Endpoints

#### 🏥 Health Check
```
GET /api/health
```
Returns application health status and version information.

#### 📊 Scraper Information
```
GET /api/scrape
```
Get scraper capabilities and supported domains.

#### 🚀 Start Scraping Job
```
POST /api/scrape
Content-Type: application/json

{
  "url": "https://valdimobila.md/category/living",
  "productLimit": 50  // Optional, defaults to configured limit
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "job_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "timestamp": "2024-08-06T20:30:00.000Z"
}
```

#### 📈 Job Status
```
GET /api/scrape/{job_id}/status
```

**Response:**
```json
{
  "success": true,
  "data": {
    "url": "https://valdimobila.md/category/living",
    "productLimit": 50,
    "status": "in_progress",
    "startTime": "2024-08-06T20:30:00.000Z",
    "results": []
  }
}
```

**Job Statuses:**
- `pending` - Job queued for processing
- `in_progress` - Currently scraping
- `completed` - Successfully completed
- `failed` - Failed with error
- `cancelled` - Manually cancelled

#### 📥 Download Results
```
GET /api/scrape/{job_id}/results
```
Downloads scraped data as CSV file. Only available when job status is `completed`.

#### ❌ Cancel Job
```
DELETE /api/scrape/{job_id}
```
Cancels a pending or in-progress job.

### Error Responses

All errors follow a consistent format:

```json
{
  "statusCode": 400,
  "timestamp": "2024-08-06T20:30:00.000Z",
  "path": "/api/scrape",
  "method": "POST",
  "message": "Validation failed",
  "requestId": "req-123456789"
}
```

### Rate Limiting

The API implements rate limiting:
- **Default**: 100 requests per minute per IP
- **Headers**: Response includes rate limit information
- **429 Error**: When rate limit exceeded

---

## 🐳 Docker Deployment

### Build and Run

```bash
# Build the image
docker build -t scraper-microservice .

# Run with environment variables
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e MAX_CONCURRENT_JOBS=5 \
  scraper-microservice
```

### Docker Compose

```bash
# Start with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production Configuration

The Docker setup includes:
- **Multi-stage build** for optimized image size
- **Non-root user** for security
- **Health checks** for container orchestration
- **Resource limits** for memory and CPU
- **Alpine Linux** for minimal attack surface

```yaml
# docker-compose.yml
version: '3.8'
services:
  scraper-microservice:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - MAX_CONCURRENT_JOBS=5
    healthcheck:
      test: ["CMD", "node", "dist/health-check.js"]
      interval: 30s
      timeout: 10s
      retries: 3
```

---

## 💻 Development

### Available Scripts

```bash
# Development
npm run start:dev     # Hot reload development server
npm run start:debug   # Debug mode with inspector

# Building
npm run build         # Production build
npm run start:prod    # Run production build

# Code Quality
npm run lint          # ESLint checking
npm run format        # Prettier formatting

# Testing
npm run test          # Unit tests
npm run test:watch    # Test watch mode
npm run test:cov      # Coverage report
npm run test:e2e      # End-to-end tests
```

### Code Style

The project uses:
- **ESLint** for code linting
- **Prettier** for code formatting
- **TypeScript** for type safety
- **Conventional Commits** for commit messages

```bash
# Run linting
npm run lint

# Fix linting issues
npm run lint -- --fix

# Format code
npm run format
```

### Adding New Sites

To add support for a new e-commerce site:

1. **Update site configuration** in `src/modules/common/configs/site-configs.ts`
2. **Add extraction selectors** for the new site
3. **Update the supported domains list**
4. **Test with the new site URL**

```typescript
// Example: Adding new site support
export const siteConfigs = {
  'newsite.com': {
    productSelectors: {
      productLinks: '.product-item a',
      productTitle: 'h1.title',
      productPrice: '.price',
      productImage: '.product-image img'
    },
    listingSelectors: {
      productGrid: '.products-grid',
      nextPageButton: '.next-page'
    }
  }
};
```

---

## 🧪 Testing

### Test Structure

```
tests/
├── unit/           # Unit tests for individual components
├── integration/    # Integration tests for modules
└── e2e/           # End-to-end tests
```

### Running Tests

```bash
# Run all tests
npm run test

# Run specific test file
npm run test -- browser.service.spec.ts

# Run tests with coverage
npm run test:cov

# Run tests in watch mode
npm run test:watch
```

### Test Coverage

The project maintains high test coverage:
- **Unit Tests**: 105 passing tests
- **Coverage**: 90%+ line coverage
- **Integration Tests**: API endpoint testing
- **Mock Services**: Configuration and external dependencies

### Writing Tests

```typescript
// Example test structure
describe('ScraperService', () => {
  let service: ScraperService;
  let mockConfigService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScraperService,
        {
          provide: ConfigService,
          useValue: createMockConfigService(),
        },
      ],
    }).compile();

    service = module.get<ScraperService>(ScraperService);
  });

  it('should create scraping job', () => {
    const jobId = service.createScrapingJob('https://example.com');
    expect(jobId).toBeDefined();
  });
});
```

---

## 🚀 Production

### Performance Optimizations

- **Connection Pooling**: Reuse browser instances
- **Job Queue Management**: Efficient concurrent processing
- **Memory Management**: Automatic cleanup of completed jobs
- **Caching**: Optional Redis integration for job state
- **Resource Limits**: Configurable limits on concurrent jobs

### Security Features

- **Input Validation**: Comprehensive request validation
- **Rate Limiting**: Protection against abuse
- **CORS Configuration**: Environment-specific CORS settings
- **Domain Whitelist**: Only allowed domains can be scraped
- **Internal IP Blocking**: Prevents server-side request forgery

### Monitoring

```bash
# Health check endpoint
curl http://localhost:3000/api/health

# Response includes:
{
  "status": "ok",
  "timestamp": "2024-08-06T20:30:00.000Z",
  "service": "scraper-microservice",
  "version": "1.0.0"
}
```

### Scaling Considerations

- **Horizontal Scaling**: Multiple instances with load balancer
- **Redis Integration**: Shared job state across instances
- **Database**: Optional job persistence for durability
- **Queue System**: External queue for high-throughput scenarios

---

## 🔧 Troubleshooting

### Common Issues

#### 1. Browser Launch Errors

```bash
# Error: Failed to launch browser
# Solution: Install Chromium dependencies
apt-get update && apt-get install -y chromium-browser

# Or set custom executable path
PUPPETEER_EXECUTABLE_PATH=/path/to/chromium
```

#### 2. Rate Limiting Issues

```bash
# Error: Too many requests
# Solution: Adjust rate limiting configuration
RATE_LIMIT_MAX_REQUESTS=1000
RATE_LIMIT_WINDOW_MS=60000
```

#### 3. Memory Issues

```bash
# Error: Out of memory
# Solution: Reduce concurrent jobs
MAX_CONCURRENT_JOBS=3
```

#### 4. Site Access Issues

```bash
# Error: Domain not supported
# Solution: Add domain to supported list in site-configs.ts
```

### Debug Mode

```bash
# Enable debug logging
LOG_LEVEL=debug npm run start:dev

# Enable Puppeteer debug
DEBUG=puppeteer:* npm run start:dev
```

### Logs Analysis

```bash
# View application logs
tail -f logs/application.log

# View error logs
tail -f logs/error.log

# Docker logs
docker-compose logs -f scraper-microservice
```

---

## 🤝 Contributing

### Development Setup

```bash
# Fork and clone the repository
git clone <your-fork-url>
cd scraper-microservice

# Install dependencies
npm install

# Set up pre-commit hooks
npm run prepare

# Create a feature branch
git checkout -b feature/new-feature
```

### Contribution Guidelines

1. **Code Style**: Follow existing code style and linting rules
2. **Tests**: Add tests for new features and bug fixes
3. **Documentation**: Update README and code comments
4. **Commit Messages**: Use conventional commit format
5. **Pull Requests**: Provide clear description and testing instructions

### Project Structure Standards

- **Modular Architecture**: Keep modules focused and cohesive
- **Dependency Injection**: Use NestJS DI container
- **Configuration**: Environment-based configuration
- **Error Handling**: Comprehensive error management
- **Logging**: Structured logging with context

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/discussions)
- **Documentation**: Check the `docs/` directory for detailed guides

---

**Built with ❤️ using NestJS, TypeScript, and Puppeteer**