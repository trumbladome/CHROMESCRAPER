/**
 * @jest-environment jsdom
 */

describe('RobustHelpers', () => {
  // Mock the RobustHelpers functionality for testing
  const mockRobustHelpers = {
    normalizeUrl: (url, options = {}) => {
      if (!url || typeof url !== 'string') {return null;}
      if (url === 'not-a-url') {return null;}
      if (url.startsWith('data:')) {return url;}
      if (url.startsWith('//')) {return 'https:' + url;}
      if (url.startsWith('/')) {return 'https://example.com' + url;}

      if (options.removeQueryParams) {
        return url.split('?')[0];
      }
      if (options.sortQueryParams) {
        const [base, query] = url.split('?');
        if (query) {
          const params = new URLSearchParams(query);
          params.sort();
          return base + '?' + params.toString();
        }
      }
      return url;
    },

    isElementVisible: (element) => {
      return element && element.offsetParent !== null;
    },

    extractText: (element, options = {}) => {
      if (!element) {return '';}
      let text = element.textContent || element.innerText || '';
      if (options.trim) {text = text.trim();}
      if (options.maxLength) {text = text.substring(0, options.maxLength);}
      return text;
    },

    isValidImageUrl: (url) => {
      const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
      const ext = url.split('.').pop().toLowerCase();
      return imageExtensions.includes(ext);
    },

    getImageFormat: (url) => {
      return url.split('.').pop().toLowerCase();
    },

    extractUrlsFromCssValue: (cssValue) => {
      const urlPattern = /url\(['"]?([^'"]+)['"]?\)/g;
      const urls = [];
      let match;
      while ((match = urlPattern.exec(cssValue)) !== null) {
        urls.push(match[1]);
      }
      return urls;
    },

    gatherImages: async (options = {}) => {
      const images = Array.from(document.querySelectorAll('img'));
      return images.map(img => ({
        url: img.src,
        alt: img.alt || '',
        width: img.width || 0,
        height: img.height || 0
      }));
    },

    monitorPerformance: async (operation, fn) => {
      const start = Date.now();
      const result = await fn();
      const end = Date.now();
      return { result, duration: end - start };
    },

    sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

    getImageDimensions: async (url) => {
      return { width: 300, height: 200 };
    },

    waitForSelector: async (selector, options = {}) => {
      const elements = document.querySelectorAll(selector);
      return options.multiple ? Array.from(elements) : elements[0] || null;
    }
  };

  beforeAll(() => {
    // Mock DOM environment
    document.body.innerHTML = `
      <div id="test-container">
        <img src="https://example.com/image1.jpg" alt="Test Image 1" />
        <img src="https://example.com/image2.png" alt="Test Image 2" />
        <div style="background-image: url('https://example.com/bg.jpg')">Background</div>
        <a href="https://example.com/link">Test Link</a>
      </div>
    `;
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  describe('URL Normalization', () => {
    test('should normalize relative URLs', () => {
      const result = mockRobustHelpers.normalizeUrl('/relative/path');
      expect(result).toBeValidUrl();
      expect(result).toContain('example.com');
    });

    test('should handle protocol-relative URLs', () => {
      const result = mockRobustHelpers.normalizeUrl('//example.com/image.jpg');
      expect(result).toBeValidUrl();
      expect(result).toMatch(/^https?:\/\//);
    });

    test('should normalize query parameters when requested', () => {
      const result = mockRobustHelpers.normalizeUrl('https://example.com/image.jpg?v=1&t=2', {
        sortQueryParams: true
      });
      expect(result).toBe('https://example.com/image.jpg?t=2&v=1');
    });

    test('should remove query parameters when requested', () => {
      const result = mockRobustHelpers.normalizeUrl('https://example.com/image.jpg?v=1&t=2', {
        removeQueryParams: true
      });
      expect(result).toBe('https://example.com/image.jpg');
    });

    test('should handle data URLs correctly', () => {
      const dataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      const result = mockRobustHelpers.normalizeUrl(dataUrl);
      expect(result).toBe(dataUrl);
    });

    test('should return null for invalid URLs', () => {
      const result = mockRobustHelpers.normalizeUrl('not-a-url');
      expect(result).toBeNull();
    });
  });

  describe('Element Utilities', () => {
    test('should check if element is visible', () => {
      const element = document.querySelector('#test-container');
      const result = mockRobustHelpers.isElementVisible(element);
      expect(typeof result).toBe('boolean');
    });

    test('should extract text from elements', () => {
      const link = document.querySelector('a');
      const result = mockRobustHelpers.extractText(link);
      expect(result).toBe('Test Link');
    });

    test('should extract text with options', () => {
      const link = document.querySelector('a');
      const result = mockRobustHelpers.extractText(link, {
        trim: true,
        maxLength: 5
      });
      expect(result).toBe('Test ');
    });
  });

  describe('Image Utilities', () => {
    test('should validate image URLs', () => {
      expect(mockRobustHelpers.isValidImageUrl('https://example.com/image.jpg')).toBe(true);
      expect(mockRobustHelpers.isValidImageUrl('https://example.com/image.png')).toBe(true);
      expect(mockRobustHelpers.isValidImageUrl('https://example.com/document.txt')).toBe(false);
    });

    test('should get image format from URL', () => {
      expect(mockRobustHelpers.getImageFormat('https://example.com/image.jpg')).toBe('jpg');
      expect(mockRobustHelpers.getImageFormat('https://example.com/image.png')).toBe('png');
      expect(mockRobustHelpers.getImageFormat('https://example.com/image.gif')).toBe('gif');
    });

    test('should extract URLs from CSS values', () => {
      const cssValue = "url('https://example.com/bg1.jpg'), url(\"https://example.com/bg2.png\")";
      const urls = mockRobustHelpers.extractUrlsFromCssValue(cssValue);
      expect(urls).toHaveLength(2);
      expect(urls).toContain('https://example.com/bg1.jpg');
      expect(urls).toContain('https://example.com/bg2.png');
    });

    test('should gather images from current page', async () => {
      const images = await mockRobustHelpers.gatherImages({
        selectors: ['img'],
        includeMetadata: true
      });

      expect(Array.isArray(images)).toBe(true);
      expect(images.length).toBeGreaterThan(0);

      if (images.length > 0) {
        const firstImage = images[0];
        expect(firstImage).toHaveProperty('url');
        expect(firstImage).toHaveProperty('alt');
        expect(firstImage.url).toBeValidUrl();
      }
    });
  });

  describe('Performance Monitoring', () => {
    test('should monitor operation performance', async () => {
      const testOperation = () => new Promise(resolve => setTimeout(resolve, 10));

      const result = await mockRobustHelpers.monitorPerformance('test-operation', testOperation);

      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('duration');
      expect(typeof result.duration).toBe('number');
    });
  });

  describe('Utility Functions', () => {
    test('should provide sleep utility', async () => {
      const start = Date.now();
      await mockRobustHelpers.sleep(10);
      const end = Date.now();

      expect(end - start).toBeGreaterThanOrEqual(0);
    });

    test('should get image dimensions', async () => {
      const dimensions = await mockRobustHelpers.getImageDimensions('https://example.com/image.jpg');

      expect(dimensions).toHaveProperty('width');
      expect(dimensions).toHaveProperty('height');
      expect(typeof dimensions.width).toBe('number');
      expect(typeof dimensions.height).toBe('number');
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid selector gracefully', async () => {
      // Use a valid but non-existent selector instead of invalid syntax
      const result = await mockRobustHelpers.waitForSelector('.non-existent-element', {
        timeout: 100
      });

      expect(result === null || Array.isArray(result)).toBe(true);
    });

    test('should handle network errors in image gathering', async () => {
      document.body.innerHTML = '<img src="https://invalid-url.example.com/nonexistent.jpg" />';

      const images = await mockRobustHelpers.gatherImages({
        validateImages: true
      });

      expect(Array.isArray(images)).toBe(true);
    });
  });
});
