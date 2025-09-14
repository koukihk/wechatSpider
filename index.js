const Spider = require('./lib/spider');
const BrowserSpider = require('./lib/browserSpider');
const Utils = require('./lib/utils');
const BasicSpider = require('./examples/basicSpider');
const BrowserSpiderExample = require('./examples/browserSpiderExample');
const WechatSpider = require('./examples/wechatSpider');

// Main spider application
class SpiderApp {
  constructor() {
    this.spiders = {
      basic: BasicSpider,
      browser: BrowserSpiderExample,
      wechat: WechatSpider
    };
  }

  // Run basic spider
  async runBasicSpider(urls, options = {}) {
    const spider = new BasicSpider(options);
    
    try {
      console.log('Running basic spider...');
      const results = await spider.scrapeMultiplePages(urls);
      
      const filename = Utils.createTimestampedFilename('basic_spider_results');
      await spider.saveData(results, filename);
      
      console.log(`Basic spider completed. Results saved to: ${filename}`);
      return results;
      
    } catch (error) {
      console.error('Basic spider failed:', error.message);
      throw error;
    }
  }

  // Run browser spider
  async runBrowserSpider(urls, options = {}) {
    const spider = new BrowserSpiderExample(options);
    
    try {
      console.log('Running browser spider...');
      const results = [];
      
      for (const url of urls) {
        try {
          const data = await spider.scrapeDynamicPage(url);
          results.push(data);
          await spider.delay(2000);
        } catch (error) {
          console.error(`Failed to scrape ${url}:`, error.message);
          results.push({ url, error: error.message, timestamp: new Date().toISOString() });
        }
      }
      
      const filename = Utils.createTimestampedFilename('browser_spider_results');
      await spider.saveData(results, filename);
      
      console.log(`Browser spider completed. Results saved to: ${filename}`);
      return results;
      
    } catch (error) {
      console.error('Browser spider failed:', error.message);
      throw error;
    } finally {
      await spider.close();
    }
  }

  // Run WeChat spider
  async runWechatSpider(urls, options = {}) {
    const spider = new WechatSpider(options);
    
    try {
      console.log('Running WeChat spider...');
      console.log('Note: Manual login may be required.');
      
      const results = [];
      
      for (const url of urls) {
        try {
          const articles = await spider.scrapeAllArticles(url, {
            maxArticles: options.maxArticles || 20,
            saveIndividually: true
          });
          results.push({
            accountUrl: url,
            articleCount: articles.length,
            articles: articles,
            timestamp: new Date().toISOString()
          });
        } catch (error) {
          console.error(`Failed to scrape WeChat account ${url}:`, error.message);
          results.push({ url, error: error.message, timestamp: new Date().toISOString() });
        }
      }
      
      const filename = Utils.createTimestampedFilename('wechat_spider_results');
      await spider.saveData(results, filename);
      
      console.log(`WeChat spider completed. Results saved to: ${filename}`);
      return results;
      
    } catch (error) {
      console.error('WeChat spider failed:', error.message);
      throw error;
    } finally {
      await spider.close();
    }
  }

  // Show help information
  showHelp() {
    console.log(`
Spider Application Help
${'='.repeat(50)}`);
    console.log('Available commands:');
    console.log('  node index.js basic <url1> <url2> ...    - Run basic HTTP spider');
    console.log('  node index.js browser <url1> <url2> ...  - Run browser spider');
    console.log('  node index.js wechat <account_url> ...   - Run WeChat article spider');
    console.log('  node index.js help                       - Show this help');
    console.log('\nExamples:');
    console.log('  node index.js basic https://example.com');
    console.log('  node index.js browser https://example.com https://httpbin.org/html');
    console.log('  node index.js wechat "https://mp.weixin.qq.com/profile?src=3&timestamp=xxx"');
    console.log('\nOutput files are saved in the ./data directory\n');
  }
}

// Command line interface
async function main() {
  const app = new SpiderApp();
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === 'help') {
    app.showHelp();
    return;
  }
  
  const command = args[0];
  const urls = args.slice(1);
  
  if (urls.length === 0) {
    console.error('Error: No URLs provided');
    app.showHelp();
    process.exit(1);
  }
  
  // Validate URLs
  const invalidUrls = urls.filter(url => !Utils.isValidUrl(url));
  if (invalidUrls.length > 0) {
    console.error('Error: Invalid URLs detected:', invalidUrls);
    process.exit(1);
  }
  
  try {
    switch (command) {
      case 'basic':
        await app.runBasicSpider(urls);
        break;
        
      case 'browser':
        await app.runBrowserSpider(urls);
        break;
        
      case 'wechat':
        await app.runWechatSpider(urls, {
          maxArticles: process.env.WECHAT_MAX_ARTICLES || 20
        });
        break;
        
      default:
        console.error(`Error: Unknown command '${command}'`);
        app.showHelp();
        process.exit(1);
    }
    
  } catch (error) {
    console.error('Application error:', error.message);
    process.exit(1);
  }
}

// Export classes for use as library
module.exports = {
  Spider,
  BrowserSpider,
  Utils,
  BasicSpider,
  BrowserSpiderExample,
  WechatSpider,
  SpiderApp
};

// Run CLI if called directly
if (require.main === module) {
  main();
}