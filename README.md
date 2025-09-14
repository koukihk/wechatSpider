# Node.js Spider Project

A powerful and flexible web scraping framework built with Node.js, featuring both HTTP-based and browser-based scraping capabilities.

## Features

- **HTTP Spider**: Fast and lightweight scraping using Axios and Cheerio
- **Browser Spider**: Dynamic content scraping using Puppeteer
- **WeChat Spider**: Specialized scraper for WeChat public account articles
- **Configurable**: Flexible configuration system with environment variable support
- **Rate Limiting**: Built-in rate limiting and request throttling
- **Error Handling**: Robust error handling with retry mechanisms
- **Data Export**: JSON data export with timestamp support
- **Screenshot Capture**: Automated screenshot functionality
- **Comment Extraction**: Extract comments and replies from articles
- **Modular Design**: Clean, extensible architecture

## Installation

1. Clone or download this project
2. Install dependencies:

```bash
npm install
```

3. Copy environment configuration:

```bash
cp .env.example .env
```

4. Edit `.env` file with your preferred settings

## Quick Start

### Basic HTTP Scraping

```bash
# Scrape single URL
node index.js basic https://example.com

# Scrape multiple URLs
node index.js basic https://example.com https://httpbin.org/html
```

### Browser-based Scraping

```bash
# Scrape dynamic content
node index.js browser https://example.com

# Scrape multiple pages with browser
node index.js browser https://example.com https://httpbin.org/html
```

### WeChat Public Account Scraping

```bash
# Scrape WeChat public account articles
node index.js wechat "https://mp.weixin.qq.com/profile?src=3&timestamp=xxx"

# Set maximum articles to scrape
WECHAT_MAX_ARTICLES=50 node index.js wechat "account_url"
```

⚠️ **Important**: WeChat scraping requires manual login and should only be used for legitimate research purposes.

### Show Help

```bash
node index.js help
```

## Project Structure

```
spider/
├── lib/                    # Core library files
│   ├── spider.js          # HTTP-based spider class
│   ├── browserSpider.js   # Browser-based spider class
│   └── utils.js           # Utility functions
├── examples/              # Example implementations
│   ├── basicSpider.js     # Basic HTTP spider example
│   ├── browserSpiderExample.js # Browser spider example
│   └── wechatSpider.js    # WeChat public account spider
├── docs/                  # Documentation
│   └── wechat-scraping-guide.md # WeChat scraping guide
├── config/                # Configuration files
│   ├── default.json       # Default configuration
│   └── config.js          # Configuration manager
├── data/                  # Output data directory
├── logs/                  # Log files directory
├── index.js               # Main application entry point
├── package.json           # Project dependencies
├── .env.example           # Environment variables template
└── README.md              # This file
```

## Usage as Library

### HTTP Spider

```javascript
const { Spider } = require('./index');

const spider = new Spider({
  timeout: 10000,
  retries: 3,
  delay: 1000
});

// Fetch and parse HTML
const html = await spider.fetch('https://example.com');
const $ = spider.parse(html);

// Extract data using selectors
const data = spider.extract(html, {
  title: 'title',
  links: { selector: 'a', multiple: true },
  description: { selector: 'meta[name="description"]', attr: 'content' }
});

// Save data
await spider.saveData(data, 'results.json');
```

### Browser Spider

```javascript
const { BrowserSpider } = require('./index');

const spider = new BrowserSpider({
  headless: true,
  timeout: 30000
});

// Initialize browser
await spider.init();

// Navigate to page
await spider.goto('https://example.com');

// Extract data using page evaluation
const data = await spider.extract(() => {
  return {
    title: document.title,
    links: Array.from(document.querySelectorAll('a')).map(a => ({
      href: a.href,
      text: a.textContent.trim()
    }))
  };
});

// Take screenshot
await spider.screenshot('example.png');

// Close browser
await spider.close();
```

### WeChat Spider

```javascript
const { WechatSpider } = require('./index');

const spider = new WechatSpider({
  headless: false, // Show browser for manual login
  timeout: 60000
});

// Scrape WeChat public account articles
const articles = await spider.scrapeAllArticles(accountUrl, {
  maxArticles: 20,
  saveIndividually: true,
  includeComments: true
});

// Close browser
await spider.close();
```

**Note**: See `docs/wechat-scraping-guide.md` for detailed WeChat scraping instructions.

## Configuration

### Environment Variables

Key environment variables (see `.env.example` for full list):

- `SPIDER_TIMEOUT`: HTTP request timeout (default: 10000ms)
- `SPIDER_RETRIES`: Number of retry attempts (default: 3)
- `BROWSER_HEADLESS`: Run browser in headless mode (default: true)
- `RATE_LIMIT_ENABLED`: Enable rate limiting (default: true)
- `REQUESTS_PER_SECOND`: Rate limit requests per second (default: 2)
- `WECHAT_MAX_ARTICLES`: Maximum articles to scrape from WeChat (default: 20)

### Configuration Files

- `config/default.json`: Default configuration settings
- `config/wechat.json`: WeChat-specific configuration
- `config/development.json`: Development environment overrides
- `config/production.json`: Production environment overrides

## API Reference

### Spider Class

#### Constructor
```javascript
new Spider(options)
```

#### Methods
- `fetch(url, config)`: Fetch HTML content from URL
- `parse(html)`: Parse HTML with Cheerio
- `extract(html, selectors)`: Extract data using CSS selectors
- `saveData(data, filename)`: Save data to JSON file
- `delay(ms)`: Delay execution

### BrowserSpider Class

#### Constructor
```javascript
new BrowserSpider(options)
```

#### Methods
- `init()`: Initialize browser
- `goto(url, options)`: Navigate to URL
- `waitForSelector(selector, timeout)`: Wait for element
- `extract(function)`: Extract data using page evaluation
- `screenshot(filename)`: Take screenshot
- `click(selector)`: Click element
- `type(selector, text)`: Type text into input
- `close()`: Close browser

### WechatSpider Class

#### Constructor
```javascript
new WechatSpider(options)
```

#### Methods
- `getArticleLinks(accountUrl)`: Get all article links from account
- `scrapeArticle(articleInfo)`: Scrape individual article content
- `scrapeAllArticles(accountUrl, options)`: Scrape all articles from account
- `loadComments()`: Load comments section
- `extractComments()`: Extract comments and replies

### Utils Class

Static utility methods:
- `randomDelay(min, max)`: Generate random delay
- `cleanText(text)`: Clean and normalize text
- `extractUrls(text)`: Extract URLs from text
- `extractEmails(text)`: Extract emails from text
- `isValidUrl(string)`: Validate URL
- `retry(function, retries, delay)`: Retry function with backoff

## Output

All scraped data is saved to the `data/` directory in JSON format with timestamps:

```json
{
  "url": "https://example.com",
  "title": "Example Domain",
  "description": "This domain is for use in illustrative examples",
  "links": [
    {
      "href": "https://www.iana.org/domains/example",
      "text": "More information..."
    }
  ],
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Error Handling

The spider includes comprehensive error handling:

- Automatic retries with exponential backoff
- Timeout protection
- Invalid URL detection
- Network error recovery
- Graceful degradation

## Rate Limiting

Built-in rate limiting prevents overwhelming target servers:

- Configurable requests per second
- Random delays between requests
- Burst limit protection
- Respectful crawling practices

## Best Practices

1. **Respect robots.txt**: Always check and respect robots.txt files
2. **Use delays**: Add delays between requests to avoid overwhelming servers
3. **Handle errors**: Implement proper error handling and logging
4. **Monitor resources**: Keep track of memory and CPU usage
5. **Be ethical**: Only scrape public data and respect terms of service
6. **WeChat Guidelines**: 
   - Only scrape with permission
   - Respect content creators' rights
   - Use for research/educational purposes only
   - Follow platform terms of service

## Troubleshooting

### Common Issues

1. **Puppeteer installation fails**:
   ```bash
   npm install puppeteer --unsafe-perm=true
   ```

2. **Browser won't start**:
   - Check if Chrome/Chromium is installed
   - Try running with `--no-sandbox` flag
   - Set `BROWSER_HEADLESS=false` for debugging

3. **Rate limiting errors**:
   - Increase delays between requests
   - Reduce `REQUESTS_PER_SECOND` value
   - Check target website's rate limiting policies

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

ISC License - see package.json for details

## WeChat Scraping Considerations

### Legal and Ethical Guidelines
- ⚠️ **Use only for legitimate research and educational purposes**
- ⚠️ **Obtain permission from content creators when possible**
- ⚠️ **Respect WeChat's terms of service**
- ⚠️ **Do not use for commercial purposes without proper authorization**
- ⚠️ **Be mindful of copyright and intellectual property rights**

### Technical Limitations
- Manual login may be required
- Rate limiting and anti-bot measures
- Some content may require special permissions
- Comments may not be available for all articles

For detailed WeChat scraping instructions, see `docs/wechat-scraping-guide.md`.

## Disclaimer

This tool is for educational and legitimate research purposes only. Always respect website terms of service, robots.txt files, and applicable laws when scraping web content. Users are responsible for ensuring their use complies with all relevant laws and platform policies.