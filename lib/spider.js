const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs').promises;
const path = require('path');

class Spider {
  constructor(options = {}) {
    this.options = {
      timeout: 10000,
      retries: 3,
      delay: 1000,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      ...options
    };
    
    this.axiosInstance = axios.create({
      timeout: this.options.timeout,
      headers: {
        'User-Agent': this.options.userAgent
      }
    });
  }

  // Fetch HTML content from URL
  async fetch(url, config = {}) {
    let retries = this.options.retries;
    
    while (retries > 0) {
      try {
        console.log(`Fetching: ${url}`);
        const response = await this.axiosInstance.get(url, config);
        return response.data;
      } catch (error) {
        retries--;
        console.log(`Error fetching ${url}: ${error.message}. Retries left: ${retries}`);
        
        if (retries === 0) {
          throw error;
        }
        
        await this.delay(this.options.delay);
      }
    }
  }

  // Parse HTML content with cheerio
  parse(html) {
    return cheerio.load(html);
  }

  // Extract data using CSS selectors
  extract(html, selectors) {
    const $ = this.parse(html);
    const result = {};
    
    for (const [key, selector] of Object.entries(selectors)) {
      if (typeof selector === 'string') {
        result[key] = $(selector).text().trim();
      } else if (selector.multiple) {
        result[key] = [];
        $(selector.selector).each((i, el) => {
          result[key].push($(el).text().trim());
        });
      } else if (selector.attr) {
        result[key] = $(selector.selector).attr(selector.attr);
      }
    }
    
    return result;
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

  // Delay execution
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Log with timestamp
  log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
  }
}

module.exports = Spider;