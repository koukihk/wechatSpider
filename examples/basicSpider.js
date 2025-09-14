const Spider = require('../lib/spider');
const Utils = require('../lib/utils');

class BasicSpider extends Spider {
  constructor(options = {}) {
    super(options);
  }

  // Scrape basic page information
  async scrapePage(url) {
    try {
      const html = await this.fetch(url);
      const $ = this.parse(html);
      
      const data = {
        url: url,
        title: $('title').text().trim(),
        description: $('meta[name="description"]').attr('content') || '',
        keywords: $('meta[name="keywords"]').attr('content') || '',
        links: [],
        images: [],
        timestamp: new Date().toISOString()
      };
      
      // Extract all links
      $('a[href]').each((i, el) => {
        const href = $(el).attr('href');
        const text = $(el).text().trim();
        if (href && text) {
          data.links.push({ href, text });
        }
      });
      
      // Extract all images
      $('img[src]').each((i, el) => {
        const src = $(el).attr('src');
        const alt = $(el).attr('alt') || '';
        if (src) {
          data.images.push({ src, alt });
        }
      });
      
      this.log(`Scraped ${data.links.length} links and ${data.images.length} images from ${url}`);
      return data;
      
    } catch (error) {
      this.log(`Error scraping ${url}: ${error.message}`);
      throw error;
    }
  }

  // Scrape multiple pages
  async scrapeMultiplePages(urls) {
    const results = [];
    
    for (const url of urls) {
      try {
        const data = await this.scrapePage(url);
        results.push(data);
        
        // Random delay between requests
        await Utils.randomDelay(1000, 3000);
        
      } catch (error) {
        this.log(`Failed to scrape ${url}: ${error.message}`);
        results.push({ url, error: error.message, timestamp: new Date().toISOString() });
      }
    }
    
    return results;
  }
}

// Example usage
async function main() {
  const spider = new BasicSpider({
    timeout: 10000,
    retries: 3,
    delay: 1000
  });
  
  const urls = [
    'https://example.com',
    'https://httpbin.org/html',
    'https://jsonplaceholder.typicode.com'
  ];
  
  try {
    console.log('Starting basic spider example...');
    const results = await spider.scrapeMultiplePages(urls);
    
    // Save results
    const filename = Utils.createTimestampedFilename('basic_spider_results');
    await spider.saveData(results, filename);
    
    console.log(`Scraping completed. Results saved to: ${filename}`);
    console.log(`Total pages scraped: ${results.length}`);
    
  } catch (error) {
    console.error('Spider execution failed:', error.message);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = BasicSpider;