const BrowserSpider = require('../lib/browserSpider');
const Utils = require('../lib/utils');
const path = require('path');

class WechatSpider extends BrowserSpider {
  constructor(options = {}) {
    super({
      headless: false, // Show browser for manual login if needed
      timeout: 60000,
      viewport: { width: 1920, height: 1080 },
      ...options
    });
    
    this.articleUrls = [];
    this.scrapedArticles = [];
  }

  // Get all article links from WeChat public account
  async getArticleLinks(accountUrl) {
    try {
      await this.goto(accountUrl);
      
      // Wait for page to load
      await this.delay(3000);
      
      // Check if login is required
      const needLogin = await this.page.evaluate(() => {
        return document.querySelector('.login_box') !== null;
      });
      
      if (needLogin) {
        console.log('Login required. Please login manually and press Enter to continue...');
        await this.waitForManualLogin();
      }
      
      // Scroll to load more articles
      await this.scrollToLoadMore();
      
      // Extract article links
      const articleLinks = await this.page.evaluate(() => {
        const links = [];
        const articleElements = document.querySelectorAll('a[href*="mp.weixin.qq.com"]');
        
        articleElements.forEach(el => {
          const href = el.href;
          const title = el.textContent.trim() || el.querySelector('h3, h4, .title')?.textContent.trim();
          const publishTime = el.closest('.msg_item')?.querySelector('.publish_time')?.textContent.trim();
          
          if (href && title && href.includes('mp.weixin.qq.com')) {
            links.push({
              url: href,
              title: title,
              publishTime: publishTime || '',
              extractedAt: new Date().toISOString()
            });
          }
        });
        
        return links;
      });
      
      this.articleUrls = articleLinks;
      this.log(`Found ${articleLinks.length} articles`);
      
      return articleLinks;
      
    } catch (error) {
      this.log(`Error getting article links: ${error.message}`);
      throw error;
    }
  }

  // Wait for manual login
  async waitForManualLogin() {
    return new Promise((resolve) => {
      const readline = require('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      rl.question('Press Enter after login: ', () => {
        rl.close();
        resolve();
      });
    });
  }

  // Scroll to load more articles
  async scrollToLoadMore() {
    let previousHeight = 0;
    let currentHeight = await this.page.evaluate('document.body.scrollHeight');
    
    while (previousHeight !== currentHeight) {
      previousHeight = currentHeight;
      
      // Scroll to bottom
      await this.page.evaluate('window.scrollTo(0, document.body.scrollHeight)');
      
      // Wait for new content to load
      await this.delay(2000);
      
      // Check for "Load More" button
      const loadMoreButton = await this.page.$('.more_msg');
      if (loadMoreButton) {
        await loadMoreButton.click();
        await this.delay(3000);
      }
      
      currentHeight = await this.page.evaluate('document.body.scrollHeight');
    }
  }

  // Scrape individual article content
  async scrapeArticle(articleInfo) {
    try {
      await this.goto(articleInfo.url);
      await this.delay(3000);
      
      // Extract article content
      const articleData = await this.page.evaluate(() => {
        const content = {
          title: '',
          author: '',
          publishTime: '',
          content: '',
          images: [],
          readCount: '',
          likeCount: '',
          comments: []
        };
        
        // Extract basic info
        content.title = document.querySelector('#activity-name, .rich_media_title')?.textContent.trim() || '';
        content.author = document.querySelector('.rich_media_meta_text, .account_nickname')?.textContent.trim() || '';
        content.publishTime = document.querySelector('#publish_time, .rich_media_meta_text')?.textContent.trim() || '';
        
        // Extract main content
        const contentElement = document.querySelector('#js_content, .rich_media_content');
        if (contentElement) {
          content.content = contentElement.innerText.trim();
          
          // Extract images
          const images = contentElement.querySelectorAll('img');
          images.forEach(img => {
            if (img.src) {
              content.images.push({
                src: img.src,
                alt: img.alt || '',
                title: img.title || ''
              });
            }
          });
        }
        
        // Extract engagement metrics
        content.readCount = document.querySelector('#readNum, .read_num')?.textContent.trim() || '0';
        content.likeCount = document.querySelector('#likeNum, .like_num')?.textContent.trim() || '0';
        
        return content;
      });
      
      // Load and extract comments
      await this.loadComments();
      const comments = await this.extractComments();
      articleData.comments = comments;
      
      // Add metadata
      articleData.url = articleInfo.url;
      articleData.scrapedAt = new Date().toISOString();
      articleData.originalTitle = articleInfo.title;
      
      this.log(`Scraped article: ${articleData.title}`);
      return articleData;
      
    } catch (error) {
      this.log(`Error scraping article ${articleInfo.url}: ${error.message}`);
      return {
        url: articleInfo.url,
        error: error.message,
        scrapedAt: new Date().toISOString()
      };
    }
  }

  // Load comments section
  async loadComments() {
    try {
      // Look for comment section
      const commentButton = await this.page.$('.discuss_container, #js_cmt_area, .comment_area');
      if (commentButton) {
        await commentButton.click();
        await this.delay(2000);
        
        // Load more comments if available
        let loadMoreComments = await this.page.$('.more_comment, .load_more');
        while (loadMoreComments) {
          await loadMoreComments.click();
          await this.delay(1500);
          loadMoreComments = await this.page.$('.more_comment, .load_more');
        }
      }
    } catch (error) {
      this.log(`Error loading comments: ${error.message}`);
    }
  }

  // Extract comments
  async extractComments() {
    try {
      return await this.page.evaluate(() => {
        const comments = [];
        const commentElements = document.querySelectorAll('.discuss_item, .comment_item, .cmt_item');
        
        commentElements.forEach(el => {
          const comment = {
            author: '',
            content: '',
            time: '',
            likeCount: '0',
            replies: []
          };
          
          comment.author = el.querySelector('.discuss_author, .comment_author, .cmt_author')?.textContent.trim() || '';
          comment.content = el.querySelector('.discuss_message, .comment_content, .cmt_content')?.textContent.trim() || '';
          comment.time = el.querySelector('.discuss_time, .comment_time, .cmt_time')?.textContent.trim() || '';
          comment.likeCount = el.querySelector('.discuss_like_num, .like_num')?.textContent.trim() || '0';
          
          // Extract replies if any
          const replyElements = el.querySelectorAll('.reply_item, .sub_comment');
          replyElements.forEach(replyEl => {
            const reply = {
              author: replyEl.querySelector('.reply_author')?.textContent.trim() || '',
              content: replyEl.querySelector('.reply_content')?.textContent.trim() || '',
              time: replyEl.querySelector('.reply_time')?.textContent.trim() || ''
            };
            if (reply.content) {
              comment.replies.push(reply);
            }
          });
          
          if (comment.content) {
            comments.push(comment);
          }
        });
        
        return comments;
      });
    } catch (error) {
      this.log(`Error extracting comments: ${error.message}`);
      return [];
    }
  }

  // Scrape all articles from account
  async scrapeAllArticles(accountUrl, options = {}) {
    const { maxArticles = 50, saveIndividually = true } = options;
    
    try {
      // Get article links
      const articleLinks = await this.getArticleLinks(accountUrl);
      
      if (articleLinks.length === 0) {
        this.log('No articles found');
        return [];
      }
      
      // Limit articles if specified
      const articlesToScrape = articleLinks.slice(0, maxArticles);
      this.log(`Scraping ${articlesToScrape.length} articles`);
      
      // Scrape each article
      for (let i = 0; i < articlesToScrape.length; i++) {
        const articleInfo = articlesToScrape[i];
        
        try {
          const articleData = await this.scrapeArticle(articleInfo);
          this.scrapedArticles.push(articleData);
          
          // Save individual article if requested
          if (saveIndividually && articleData.title) {
            const filename = `wechat_article_${Utils.generateHash(articleData.url)}.json`;
            await this.saveData(articleData, filename);
          }
          
          // Random delay between articles
          await Utils.randomDelay(2000, 5000);
          
          this.log(`Progress: ${i + 1}/${articlesToScrape.length} articles completed`);
          
        } catch (error) {
          this.log(`Failed to scrape article ${i + 1}: ${error.message}`);
        }
      }
      
      // Save summary
      const summary = {
        accountUrl,
        totalArticles: this.scrapedArticles.length,
        scrapedAt: new Date().toISOString(),
        articles: this.scrapedArticles
      };
      
      const summaryFilename = Utils.createTimestampedFilename('wechat_articles_summary');
      await this.saveData(summary, summaryFilename);
      
      this.log(`Scraping completed. ${this.scrapedArticles.length} articles saved`);
      return this.scrapedArticles;
      
    } catch (error) {
      this.log(`Error in scrapeAllArticles: ${error.message}`);
      throw error;
    }
  }
}

// Example usage
async function main() {
  const spider = new WechatSpider({
    headless: false // Keep browser visible for manual login
  });
  
  try {
    console.log('Starting WeChat article scraper...');
    console.log('Note: You may need to login manually when prompted.');
    
    // Replace with actual WeChat public account URL
    const accountUrl = 'https://mp.weixin.qq.com/profile?src=3&timestamp=1234567890&ver=1';
    
    const articles = await spider.scrapeAllArticles(accountUrl, {
      maxArticles: 10, // Limit for testing
      saveIndividually: true
    });
    
    console.log(`Successfully scraped ${articles.length} articles`);
    
  } catch (error) {
    console.error('Scraping failed:', error.message);
  } finally {
    await spider.close();
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = WechatSpider;