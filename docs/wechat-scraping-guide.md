# 微信公众号爬虫使用指南

## 重要声明

⚠️ **法律和道德声明**
- 本工具仅供学习和研究目的使用
- 请遵守微信平台的使用条款和相关法律法规
- 不得用于商业用途或恶意爬取
- 请尊重内容创作者的版权
- 建议在爬取前获得公众号运营者的许可

## 功能特性

- ✅ 获取公众号所有文章链接
- ✅ 爬取文章完整内容（标题、作者、正文、图片）
- ✅ 提取文章评论和回复
- ✅ 获取阅读量、点赞数等互动数据
- ✅ 支持手动登录处理
- ✅ 自动滚动加载更多内容
- ✅ 按文章单独保存数据
- ✅ 智能延时避免反爬

## 使用方法

### 1. 基本使用

```javascript
const WechatSpider = require('./examples/wechatSpider');

const spider = new WechatSpider({
  headless: false, // 显示浏览器窗口，便于手动登录
  timeout: 60000
});

// 爬取指定公众号的文章
const articles = await spider.scrapeAllArticles(accountUrl, {
  maxArticles: 20,
  saveIndividually: true
});
```

### 2. 命令行使用

```bash
# 运行微信公众号爬虫
node examples/wechatSpider.js
```

### 3. 配置选项

```javascript
const options = {
  maxArticles: 50,        // 最大爬取文章数
  saveIndividually: true, // 是否单独保存每篇文章
  includeComments: true,  // 是否包含评论
  includeImages: true     // 是否包含图片信息
};
```

## 获取公众号链接

### 方法1：通过微信公众平台
1. 访问 https://mp.weixin.qq.com/
2. 登录后搜索目标公众号
3. 进入公众号主页
4. 复制浏览器地址栏的URL

### 方法2：通过搜狗微信搜索
1. 访问 https://weixin.sogou.com/
2. 搜索公众号名称
3. 点击进入公众号
4. 复制URL

### 方法3：通过微信客户端
1. 在微信中打开公众号
2. 点击右上角菜单
3. 选择"复制链接"

## 使用流程

### 步骤1：准备工作
```bash
# 确保已安装依赖
npm install

# 创建数据目录
mkdir -p data/wechat
```

### 步骤2：运行爬虫
```javascript
const spider = new WechatSpider();

// 替换为实际的公众号URL
const accountUrl = 'https://mp.weixin.qq.com/profile?src=3&timestamp=xxx';

try {
  const articles = await spider.scrapeAllArticles(accountUrl);
  console.log(`成功爬取 ${articles.length} 篇文章`);
} finally {
  await spider.close();
}
```

### 步骤3：处理登录
- 程序会自动检测是否需要登录
- 如需登录，请在浏览器中手动完成登录
- 登录完成后按回车键继续

### 步骤4：数据输出
爬取的数据会保存在以下位置：
- `data/wechat_article_[hash].json` - 单篇文章数据
- `data/wechat_articles_summary_[timestamp].json` - 汇总数据

## 数据结构

### 文章数据结构
```json
{
  "title": "文章标题",
  "author": "作者名称",
  "publishTime": "发布时间",
  "content": "文章正文内容",
  "images": [
    {
      "src": "图片URL",
      "alt": "图片描述",
      "title": "图片标题"
    }
  ],
  "readCount": "阅读数",
  "likeCount": "点赞数",
  "comments": [
    {
      "author": "评论者",
      "content": "评论内容",
      "time": "评论时间",
      "likeCount": "点赞数",
      "replies": [
        {
          "author": "回复者",
          "content": "回复内容",
          "time": "回复时间"
        }
      ]
    }
  ],
  "url": "文章URL",
  "scrapedAt": "爬取时间"
}
```

## 常见问题

### Q1: 为什么需要手动登录？
A: 微信公众平台有严格的反爬机制，需要登录才能访问完整内容。

### Q2: 爬取速度很慢怎么办？
A: 这是正常现象，程序内置了延时机制避免被封禁。可以调整配置中的延时参数。

### Q3: 无法获取评论怎么办？
A: 部分文章可能关闭了评论功能，或者评论需要特殊权限才能查看。

### Q4: 图片无法下载？
A: 程序只提取图片URL，不下载图片文件。如需下载，可以基于URL自行实现。

### Q5: 被检测为机器人怎么办？
A: 增加延时时间，减少并发请求，或者更换IP地址。

## 技术限制

1. **反爬机制**: 微信有严格的反爬虫检测
2. **登录要求**: 大部分内容需要登录才能访问
3. **频率限制**: 过快的请求会被限制
4. **内容限制**: 部分付费或会员内容无法获取
5. **动态加载**: 评论等内容可能需要额外操作才能加载

## 最佳实践

1. **合理延时**: 设置合适的请求间隔
2. **小批量测试**: 先爬取少量文章测试
3. **错误处理**: 做好异常情况的处理
4. **数据备份**: 及时备份爬取的数据
5. **遵守规则**: 遵守平台使用条款

## 配置文件说明

配置文件位置：`config/wechat.json`

主要配置项：
- `maxArticles`: 最大爬取文章数量
- `articleDelay`: 文章间延时设置
- `includeComments`: 是否爬取评论
- `saveIndividually`: 是否单独保存文章

## 故障排除

### 浏览器启动失败
```bash
# 安装Chrome浏览器
# Windows: 下载安装Chrome
# 或者使用Chromium
npm install puppeteer --unsafe-perm=true
```

### 内存不足
```javascript
// 减少并发数量
const spider = new WechatSpider({
  maxArticles: 10 // 减少文章数量
});
```

### 网络超时
```javascript
// 增加超时时间
const spider = new WechatSpider({
  timeout: 120000 // 2分钟
});
```

## 法律风险提示

使用本工具前请注意：

1. 确保有权访问目标内容
2. 不要用于商业用途
3. 遵守相关法律法规
4. 尊重知识产权
5. 避免对服务器造成过大负担

---

**免责声明**: 本工具仅供学习研究使用，使用者需自行承担使用风险和法律责任。