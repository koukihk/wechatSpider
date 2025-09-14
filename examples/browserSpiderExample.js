const BrowserSpider = require('../lib/browserSpider');
const Utils = require('../lib/utils');

class BrowserSpiderExample extends BrowserSpider {
  constructor(options = {}) {
    super(options);
  }

  // Scrape dynamic content from a page
  async scrapeDynamicPage(url) {
    try {
      await this.goto(url);
      
      // Wait for content to load
      await this.delay(2000);
      
      // Extract data using page evaluation
      const data = await this.extract(() => {
        return {
          url: window.location.href,
          title: document.title,
          headings: Array.from(document.querySelectorAll('h1, h2, h3')).map(h => ({
            tag: h.tagName.toLowerCase(),
            text: h.textContent.trim()
          })),
          paragraphs: Array.from(document.querySelectorAll('p')).map(p => p.textContent.trim()).filter(text => text.length > 0),
          links: Array.from(document.querySelectorAll('a[href]')).map(a => ({
            href: a.href,
            text: a.textContent.trim()
          })).filter(link => link.text.length > 0),
          timestamp: new Date().toISOString()
        };
      });
      
      this.log(`Scraped dynamic content from ${url}`);
      return data;
      
    } catch (error) {
      this.log(`Error scraping dynamic page ${url}: ${error.message}`);
      throw error;
    }
  }

  // Scrape search results (example with a search form)
  async scrapeSearchResults(searchUrl, searchTerm) {
    try {
      await this.goto(searchUrl);
      
      // Wait for search form
      await this.waitForSelector('input[type="search"], input[name="q"], input[name="search"]');
      
      // Type search term
      const searchInput = 'input[type="search"], input[name="q"], input[name="search"]';
      await this.type(searchInput, searchTerm);
      
      // Submit search (press Enter)
      await this.page.keyboard.press('Enter');
      
      // Wait for results to load
      await this.delay(3000);
      
      // Extract search results
      const results = await this.extract(() => {
        const resultElements = document.querySelectorAll('a[href], .result, .search-result');
        return Array.from(resultElements).slice(0, 10).map((el, index) => ({
          position: index + 1,
          title: el.textContent.trim(),
          href: el.href || '',
          snippet: el.getAttribute('data-snippet') || ''
        })).filter(result => result.title.length > 0);
      });
      
      return {
        searchTerm,
        searchUrl,
        results,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      this.log(`Error scraping search results: ${error.message}`);
      throw error;
    }
  }

  // Take screenshots of pages
  async captureScreenshots(urls) {
    const screenshots = [];
    
    for (const url of urls) {
      try {
        await this.goto(url);
        await this.delay(2000);
        
        const filename = `screenshot_${Utils.generateHash(url)}_${Utils.formatTimestamp()}.png`;
        await this.screenshot(filename);
        
        screenshots.push({
          url,
          filename,
          timestamp: new Date().toISOString()
        });
        
        this.log(`Screenshot captured for ${url}`);
        
      } catch (error) {
        this.log(`Failed to capture screenshot for ${url}: ${error.message}`);
        screenshots.push({
          url,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    return screenshots;
  }
}

// Example usage
async function main() {
  const spider = new BrowserSpiderExample({
    headless: true,
    timeout: 30000
  });
  
  try {
    console.log('Starting browser spider example...');
    
    // Example 1: Scrape dynamic content
    const dynamicUrls = [
      'https://example.com',
      'https://httpbin.org/html'
    ];
    
    const dynamicResults = [];
    for (const url of dynamicUrls) {
      try {
        const data = await spider.scrapeDynamicPage(url);
        dynamicResults.push(data);
        await spider.delay(2000);
      } catch (error) {
        console.error(`Failed to scrape ${url}:`, error.message);
      }
    }
    
    // Save dynamic content results
    if (dynamicResults.length > 0) {
      const dynamicFilename = Utils.createTimestampedFilename('browser_spider_dynamic');
      await spider.saveData(dynamicResults, dynamicFilename);
      console.log(`Dynamic content results saved to: ${dynamicFilename}`);
    }
    
    // Example 2: Capture screenshots
    const screenshotUrls = ['https://example.com'];
    const screenshots = await spider.captureScreenshots(screenshotUrls);
    
    if (screenshots.length > 0) {
      const screenshotFilename = Utils.createTimestampedFilename('browser_spider_screenshots');
      await spider.saveData(screenshots, screenshotFilename);
      console.log(`Screenshot results saved to: ${screenshotFilename}`);
    }
    
    console.log('Browser spider example completed successfully');
    
  } catch (error) {
    console.error('Browser spider execution failed:', error.message);
  } finally {
    await spider.close();
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = BrowserSpiderExample;