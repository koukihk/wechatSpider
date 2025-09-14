const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

class BrowserSpider {
  constructor(options = {}) {
    this.options = {
      headless: true,
      timeout: 30000,
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      ...options
    };
    
    this.browser = null;
    this.page = null;
  }

  // Initialize browser
  async init() {
    try {
      console.log('Launching browser...');
      this.browser = await puppeteer.launch({
        headless: this.options.headless,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      this.page = await this.browser.newPage();
      await this.page.setViewport(this.options.viewport);
      await this.page.setUserAgent(this.options.userAgent);
      
      console.log('Browser initialized successfully');
    } catch (error) {
      console.error(`Error initializing browser: ${error.message}`);
      throw error;
    }
  }

  // Navigate to URL and wait for content
  async goto(url, waitOptions = {}) {
    if (!this.page) {
      await this.init();
    }
    
    try {
      console.log(`Navigating to: ${url}`);
      await this.page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: this.options.timeout,
        ...waitOptions
      });
      
      return this.page;
    } catch (error) {
      console.error(`Error navigating to ${url}: ${error.message}`);
      throw error;
    }
  }

  // Wait for selector to appear
  async waitForSelector(selector, timeout = 5000) {
    try {
      await this.page.waitForSelector(selector, { timeout });
    } catch (error) {
      console.error(`Selector ${selector} not found within ${timeout}ms`);
      throw error;
    }
  }

  // Extract data using page evaluation
  async extract(extractFunction) {
    try {
      return await this.page.evaluate(extractFunction);
    } catch (error) {
      console.error(`Error extracting data: ${error.message}`);
      throw error;
    }
  }

  // Take screenshot
  async screenshot(filename) {
    const screenshotDir = path.join(__dirname, '..', 'data', 'screenshots');
    
    try {
      await fs.mkdir(screenshotDir, { recursive: true });
      const filepath = path.join(screenshotDir, filename);
      await this.page.screenshot({ path: filepath, fullPage: true });
      console.log(`Screenshot saved: ${filepath}`);
    } catch (error) {
      console.error(`Error taking screenshot: ${error.message}`);
      throw error;
    }
  }

  // Get page content
  async getContent() {
    return await this.page.content();
  }

  // Click element
  async click(selector) {
    try {
      await this.page.click(selector);
      await this.page.waitForTimeout(1000); // Wait for potential page changes
    } catch (error) {
      console.error(`Error clicking ${selector}: ${error.message}`);
      throw error;
    }
  }

  // Type text into input
  async type(selector, text) {
    try {
      await this.page.type(selector, text);
    } catch (error) {
      console.error(`Error typing into ${selector}: ${error.message}`);
      throw error;
    }
  }

  // Save data to JSON file
  async saveData(data, filename) {
    const dataDir = path.join(__dirname, '..', 'data');
    const filepath = path.join(dataDir, filename);
    
    try {
      await fs.writeFile(filepath, JSON.stringify(data, null, 2));
      console.log(`Data saved to: ${filepath}`);
    } catch (error) {
      console.error(`Error saving data: ${error.message}`);
      throw error;
    }
  }

  // Close browser
  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('Browser closed');
    }
  }

  // Delay execution
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = BrowserSpider;