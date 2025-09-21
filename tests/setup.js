// Jest setup file - runs before each test
// Mock Chrome extension APIs and global objects

// Mock Chrome APIs
global.chrome = {
  runtime: {
    id: 'test-extension-id',
    getURL: jest.fn((path) => `chrome-extension://test-extension-id/${path}`),
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn()
    },
    onInstalled: {
      addListener: jest.fn()
    },
    onStartup: {
      addListener: jest.fn()
    }
  },

  tabs: {
    query: jest.fn(),
    sendMessage: jest.fn(),
    create: jest.fn(),
    get: jest.fn()
  },

  storage: {
    local: {
      get: jest.fn(),
      set: jest.fn(),
      clear: jest.fn()
    },
    sync: {
      get: jest.fn(),
      set: jest.fn(),
      clear: jest.fn()
    }
  },

  scripting: {
    executeScript: jest.fn()
  },

  downloads: {
    download: jest.fn()
  },

  notifications: {
    create: jest.fn(),
    clear: jest.fn()
  }
};

// Mock window and document for content scripts
// Don't modify location in setup - let each test handle it as needed

// Mock Image constructor for image loading tests
global.Image = class {
  constructor() {
    this.onload = null;
    this.onerror = null;
    this.src = '';
    this.naturalWidth = 300;
    this.naturalHeight = 200;
  }

  set src(value) {
    this._src = value;
    // Simulate successful image load
    setTimeout(() => {
      if (this.onload) {
        this.onload();
      }
    }, 0);
  }

  get src() {
    return this._src;
  }
};

// Mock URL constructor for URL processing tests
global.URL = class {
  constructor(url, base) {
    this.href = url;
    this.protocol = 'https:';
    this.host = 'example.com';
    this.origin = 'https://example.com';
    this.pathname = '/path';
    this.search = '';
    this.hash = '';
  }
};

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Add custom matchers
expect.extend({
  toBeValidUrl(received) {
    const urlPattern = /^https?:\/\/.+/;
    const pass = typeof received === 'string' && urlPattern.test(received);

    return {
      message: () => `expected ${received} to be a valid URL`,
      pass
    };
  },

  toHaveValidSelector(received) {
    const pass = typeof received === 'string' && received.length > 0;

    return {
      message: () => `expected ${received} to be a valid CSS selector`,
      pass
    };
  }
});
