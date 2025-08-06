// Docker health check script
import * as http from 'http';

const healthCheck = () => {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/health',
    method: 'GET',
    timeout: 5000,
  };

  const req = http.request(options, (res) => {
    console.log(`Health check status: ${res.statusCode}`);
    
    if (res.statusCode === 200) {
      process.exit(0);
    } else {
      console.error(`Health check failed with status: ${res.statusCode}`);
      process.exit(1);
    }
  });

  req.on('error', (error) => {
    console.error('Health check request failed:', error.message);
    process.exit(1);
  });

  req.on('timeout', () => {
    console.error('Health check request timed out');
    req.destroy();
    process.exit(1);
  });

  req.setTimeout(5000);
  req.end();
};

// Run health check
healthCheck();