const fs = require('fs');
const path = require('path');
require('dotenv').config();

class Config {
  constructor() {
    this.config = this.loadConfig();
  }

  // Load configuration from files and environment variables
  loadConfig() {
    // Load default configuration
    const defaultConfigPath = path.join(__dirname, 'default.json');
    let config = {};
    
    try {
      const defaultConfig = JSON.parse(fs.readFileSync(defaultConfigPath, 'utf8'));
      config = { ...defaultConfig };
    } catch (error) {
      console.warn('Warning: Could not load default configuration:', error.message);
    }
    
    // Override with environment-specific configuration if exists
    const env = process.env.NODE_ENV || 'development';
    const envConfigPath = path.join(__dirname, `${env}.json`);
    
    try {
      if (fs.existsSync(envConfigPath)) {
        const envConfig = JSON.parse(fs.readFileSync(envConfigPath, 'utf8'));
        config = this.mergeDeep(config, envConfig);
      }
    } catch (error) {
      console.warn(`Warning: Could not load ${env} configuration:`, error.message);
    }
    
    // Override with environment variables
    config = this.applyEnvironmentVariables(config);
    
    return config;
  }

  // Apply environment variables to configuration
  applyEnvironmentVariables(config) {
    const envConfig = { ...config };
    
    // Spider settings
    if (process.env.SPIDER_TIMEOUT) {
      envConfig.spider.timeout = parseInt(process.env.SPIDER_TIMEOUT);
    }
    if (process.env.SPIDER_RETRIES) {
      envConfig.spider.retries = parseInt(process.env.SPIDER_RETRIES);
    }
    if (process.env.SPIDER_DELAY) {
      envConfig.spider.delay = parseInt(process.env.SPIDER_DELAY);
    }
    if (process.env.SPIDER_USER_AGENT) {
      envConfig.spider.userAgent = process.env.SPIDER_USER_AGENT;
    }
    if (process.env.SPIDER_MAX_CONCURRENT) {
      envConfig.spider.maxConcurrent = parseInt(process.env.SPIDER_MAX_CONCURRENT);
    }
    
    // Browser settings
    if (process.env.BROWSER_HEADLESS) {
      envConfig.browser.headless = process.env.BROWSER_HEADLESS === 'true';
    }
    if (process.env.BROWSER_TIMEOUT) {
      envConfig.browser.timeout = parseInt(process.env.BROWSER_TIMEOUT);
    }
    if (process.env.BROWSER_VIEWPORT_WIDTH) {
      envConfig.browser.viewport.width = parseInt(process.env.BROWSER_VIEWPORT_WIDTH);
    }
    if (process.env.BROWSER_VIEWPORT_HEIGHT) {
      envConfig.browser.viewport.height = parseInt(process.env.BROWSER_VIEWPORT_HEIGHT);
    }
    
    // Output settings
    if (process.env.DATA_DIR) {
      envConfig.output.dataDir = process.env.DATA_DIR;
    }
    if (process.env.LOGS_DIR) {
      envConfig.output.logsDir = process.env.LOGS_DIR;
    }
    if (process.env.OUTPUT_FORMAT) {
      envConfig.output.format = process.env.OUTPUT_FORMAT;
    }
    if (process.env.ENABLE_COMPRESSION) {
      envConfig.output.compression = process.env.ENABLE_COMPRESSION === 'true';
    }
    
    // Logging settings
    if (process.env.LOG_LEVEL) {
      envConfig.logging.level = process.env.LOG_LEVEL;
    }
    
    // Rate limiting
    if (process.env.RATE_LIMIT_ENABLED) {
      envConfig.rateLimit.enabled = process.env.RATE_LIMIT_ENABLED === 'true';
    }
    if (process.env.REQUESTS_PER_SECOND) {
      envConfig.rateLimit.requestsPerSecond = parseInt(process.env.REQUESTS_PER_SECOND);
    }
    if (process.env.BURST_LIMIT) {
      envConfig.rateLimit.burstLimit = parseInt(process.env.BURST_LIMIT);
    }
    if (process.env.RANDOM_DELAY_MIN) {
      envConfig.rateLimit.randomDelay.min = parseInt(process.env.RANDOM_DELAY_MIN);
    }
    if (process.env.RANDOM_DELAY_MAX) {
      envConfig.rateLimit.randomDelay.max = parseInt(process.env.RANDOM_DELAY_MAX);
    }
    
    // Proxy settings
    if (process.env.PROXY_ENABLED) {
      envConfig.proxy.enabled = process.env.PROXY_ENABLED === 'true';
    }
    if (process.env.PROXY_HOST) {
      envConfig.proxy.host = process.env.PROXY_HOST;
    }
    if (process.env.PROXY_PORT) {
      envConfig.proxy.port = parseInt(process.env.PROXY_PORT);
    }
    if (process.env.PROXY_USERNAME) {
      envConfig.proxy.username = process.env.PROXY_USERNAME;
    }
    if (process.env.PROXY_PASSWORD) {
      envConfig.proxy.password = process.env.PROXY_PASSWORD;
    }
    if (process.env.PROXY_ROTATION) {
      envConfig.proxy.rotation = process.env.PROXY_ROTATION === 'true';
    }
    
    return envConfig;
  }

  // Deep merge two objects
  mergeDeep(target, source) {
    const output = { ...target };
    
    if (this.isObject(target) && this.isObject(source)) {
      Object.keys(source).forEach(key => {
        if (this.isObject(source[key])) {
          if (!(key in target)) {
            Object.assign(output, { [key]: source[key] });
          } else {
            output[key] = this.mergeDeep(target[key], source[key]);
          }
        } else {
          Object.assign(output, { [key]: source[key] });
        }
      });
    }
    
    return output;
  }

  // Check if value is an object
  isObject(item) {
    return item && typeof item === 'object' && !Array.isArray(item);
  }

  // Get configuration value by path
  get(path, defaultValue = null) {
    const keys = path.split('.');
    let current = this.config;
    
    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return defaultValue;
      }
    }
    
    return current;
  }

  // Get all configuration
  getAll() {
    return { ...this.config };
  }

  // Get spider configuration
  getSpiderConfig() {
    return this.get('spider', {});
  }

  // Get browser configuration
  getBrowserConfig() {
    return this.get('browser', {});
  }

  // Get output configuration
  getOutputConfig() {
    return this.get('output', {});
  }

  // Get logging configuration
  getLoggingConfig() {
    return this.get('logging', {});
  }

  // Get rate limit configuration
  getRateLimitConfig() {
    return this.get('rateLimit', {});
  }

  // Get proxy configuration
  getProxyConfig() {
    return this.get('proxy', {});
  }
}

// Create singleton instance
const config = new Config();

module.exports = config;