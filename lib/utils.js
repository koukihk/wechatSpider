const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

class Utils {
  // Generate random delay between min and max milliseconds
  static randomDelay(min = 1000, max = 3000) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  // Clean text by removing extra whitespace and special characters
  static cleanText(text) {
    if (!text) return '';
    return text
      .replace(/\s+/g, ' ')
      .replace(/[\r\n\t]/g, ' ')
      .trim();
  }

  // Extract URLs from text using regex
  static extractUrls(text) {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.match(urlRegex) || [];
  }

  // Extract emails from text using regex
  static extractEmails(text) {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    return text.match(emailRegex) || [];
  }

  // Generate MD5 hash of string
  static generateHash(text) {
    return crypto.createHash('md5').update(text).digest('hex');
  }

  // Check if URL is valid
  static isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Create directory if it doesn't exist
  static async ensureDir(dirPath) {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
  }

  // Read JSON file
  static async readJsonFile(filepath) {
    try {
      const data = await fs.readFile(filepath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error(`Error reading JSON file ${filepath}: ${error.message}`);
      return null;
    }
  }

  // Write JSON file
  static async writeJsonFile(filepath, data) {
    try {
      await this.ensureDir(path.dirname(filepath));
      await fs.writeFile(filepath, JSON.stringify(data, null, 2));
      console.log(`JSON file saved: ${filepath}`);
    } catch (error) {
      console.error(`Error writing JSON file ${filepath}: ${error.message}`);
      throw error;
    }
  }

  // Append data to JSON array file
  static async appendToJsonArray(filepath, newData) {
    try {
      let existingData = [];
      
      try {
        const fileContent = await fs.readFile(filepath, 'utf8');
        existingData = JSON.parse(fileContent);
      } catch (error) {
        // File doesn't exist or is empty, start with empty array
      }
      
      if (!Array.isArray(existingData)) {
        existingData = [];
      }
      
      existingData.push(newData);
      await this.writeJsonFile(filepath, existingData);
    } catch (error) {
      console.error(`Error appending to JSON array: ${error.message}`);
      throw error;
    }
  }

  // Format timestamp
  static formatTimestamp(date = new Date()) {
    return date.toISOString().replace(/[:.]/g, '-').slice(0, -5);
  }

  // Create filename with timestamp
  static createTimestampedFilename(prefix, extension = 'json') {
    const timestamp = this.formatTimestamp();
    return `${prefix}_${timestamp}.${extension}`;
  }

  // Retry function with exponential backoff
  static async retry(fn, maxRetries = 3, baseDelay = 1000) {
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        console.log(`Attempt ${i + 1} failed: ${error.message}`);
        
        if (i < maxRetries - 1) {
          const delay = baseDelay * Math.pow(2, i);
          console.log(`Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw lastError;
  }

  // Log with different levels
  static log(level, message) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
    
    switch (level.toLowerCase()) {
      case 'error':
        console.error(logMessage);
        break;
      case 'warn':
        console.warn(logMessage);
        break;
      case 'info':
      default:
        console.log(logMessage);
        break;
    }
  }
}

module.exports = Utils;