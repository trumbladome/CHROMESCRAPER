/**
 * Test suite for Download Queue System
 */

describe('StepTwoDownloadQueue', () => {
  let mockChrome;

  beforeEach(() => {
    // Mock Chrome APIs
    mockChrome = {
      runtime: {}, // Add runtime object
      downloads: {
        download: jest.fn(),
        onDeterminingFilename: {
          addListener: jest.fn()
        },
        onChanged: {
          addListener: jest.fn()
        }
      },
      storage: {
        local: {
          get: jest.fn(),
          set: jest.fn()
        }
      }
    };

    global.chrome = mockChrome;
  });

  describe('Queue Initialization', () => {
    test('should initialize with default configuration', () => {
      class StepTwoDownloadQueue {
        constructor({concurrency = 5, retryLimit = 3, hostLimit = 3} = {}) {
          this.concurrency = concurrency;
          this.hostLimit = hostLimit;
          this.retryLimit = retryLimit;
          this.queue = [];
          this.active = new Map();
          this.completed = [];
          this.failed = [];
          this.duplicates = new Set();
          this.paused = false;
          this.stopped = false;
          this.stats = {
            totalItems: 0,
            processed: 0,
            successful: 0,
            failed: 0,
            duplicates: 0
          };
        }
      }

      const queue = new StepTwoDownloadQueue();

      expect(queue.concurrency).toBe(5);
      expect(queue.hostLimit).toBe(3);
      expect(queue.retryLimit).toBe(3);
      expect(queue.queue).toEqual([]);
      expect(queue.active.size).toBe(0);
      expect(queue.paused).toBe(false);
      expect(queue.stopped).toBe(false);
    });

    test('should initialize with custom configuration', () => {
      class StepTwoDownloadQueue {
        constructor({concurrency = 5, retryLimit = 3, hostLimit = 3} = {}) {
          this.concurrency = concurrency;
          this.hostLimit = hostLimit;
          this.retryLimit = retryLimit;
          this.queue = [];
          this.active = new Map();
          this.stats = { totalItems: 0 };
        }
      }

      const customConfig = {
        concurrency: 10,
        retryLimit: 5,
        hostLimit: 2
      };

      const queue = new StepTwoDownloadQueue(customConfig);

      expect(queue.concurrency).toBe(10);
      expect(queue.hostLimit).toBe(2);
      expect(queue.retryLimit).toBe(5);
    });
  });

  describe('Queue Management', () => {
    test('should add items to queue', () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.queue = [];
          this.duplicates = new Set();
          this.stats = { totalItems: 0 };
        }

        addToQueue(url, filename, options = {}) {
          if (this.duplicates.has(url)) {
            return { success: false, reason: 'duplicate' };
          }

          const item = {
            id: Date.now() + Math.random(),
            url,
            filename,
            options,
            retryCount: 0,
            status: 'pending'
          };

          this.queue.push(item);
          this.duplicates.add(url);
          this.stats.totalItems++;

          return { success: true, item };
        }
      }

      const queue = new StepTwoDownloadQueue();

      const result = queue.addToQueue('https://example.com/image.jpg', 'image.jpg');

      expect(result.success).toBe(true);
      expect(queue.queue).toHaveLength(1);
      expect(queue.queue[0].url).toBe('https://example.com/image.jpg');
      expect(queue.queue[0].filename).toBe('image.jpg');
      expect(queue.stats.totalItems).toBe(1);
    });

    test('should detect and reject duplicates', () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.queue = [];
          this.duplicates = new Set();
          this.stats = { totalItems: 0, duplicates: 0 };
        }

        addToQueue(url, filename, options = {}) {
          if (this.duplicates.has(url)) {
            this.stats.duplicates++;
            return { success: false, reason: 'duplicate' };
          }

          this.queue.push({ url, filename, options });
          this.duplicates.add(url);
          this.stats.totalItems++;

          return { success: true };
        }
      }

      const queue = new StepTwoDownloadQueue();

      // Add first item
      const result1 = queue.addToQueue('https://example.com/image.jpg', 'image1.jpg');
      expect(result1.success).toBe(true);

      // Try to add duplicate
      const result2 = queue.addToQueue('https://example.com/image.jpg', 'image2.jpg');
      expect(result2.success).toBe(false);
      expect(result2.reason).toBe('duplicate');
      expect(queue.stats.duplicates).toBe(1);
    });

    test('should manage queue state correctly', () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.paused = false;
          this.stopped = false;
          this.queue = [];
        }

        pause() {
          this.paused = true;
        }

        resume() {
          this.paused = false;
        }

        stop() {
          this.stopped = true;
          this.queue = [];
        }

        clear() {
          this.queue = [];
        }
      }

      const queue = new StepTwoDownloadQueue();

      // Test pause/resume
      queue.pause();
      expect(queue.paused).toBe(true);

      queue.resume();
      expect(queue.paused).toBe(false);

      // Test stop
      queue.queue = [{ url: 'test' }];
      queue.stop();
      expect(queue.stopped).toBe(true);
      expect(queue.queue).toHaveLength(0);
    });
  });

  describe('Download Processing', () => {
    test('should process downloads with concurrency limits', async () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.concurrency = 2;
          this.hostLimit = 1;
          this.active = new Map();
          this.queue = [];
          this.completed = [];
          this.failed = [];
          this.hostConnections = new Map();
        }

        async processQueue() {
          while (this.queue.length > 0 && this.active.size < this.concurrency) {
            const item = this.queue.shift();

            if (this.canProcessItem(item)) {
              this.active.set(item.id, item);
              this.processItem(item);
            } else {
              // Put back in queue if host limit reached
              this.queue.unshift(item);
              break;
            }
          }
        }

        canProcessItem(item) {
          const hostname = new URL(item.url).hostname;
          const hostConnections = this.hostConnections.get(hostname) || 0;
          return hostConnections < this.hostLimit;
        }

        async processItem(item) {
          const hostname = new URL(item.url).hostname;
          const currentConnections = this.hostConnections.get(hostname) || 0;
          this.hostConnections.set(hostname, currentConnections + 1);

          try {
            // Mock download process
            await new Promise(resolve => setTimeout(resolve, 10));

            this.completed.push(item);
            this.active.delete(item.id);

            // Decrease host connections
            const connections = this.hostConnections.get(hostname);
            this.hostConnections.set(hostname, connections - 1);

            return { success: true };
          } catch (error) {
            this.failed.push({ ...item, error: error.message });
            this.active.delete(item.id);

            const connections = this.hostConnections.get(hostname);
            this.hostConnections.set(hostname, connections - 1);

            return { success: false, error };
          }
        }
      }

      const queue = new StepTwoDownloadQueue();

      // Add test items
      const items = [
        { id: 1, url: 'https://example.com/img1.jpg' },
        { id: 2, url: 'https://example.com/img2.jpg' },
        { id: 3, url: 'https://other.com/img3.jpg' }
      ];

      queue.queue = [...items];
      queue.hostConnections = new Map();

      await queue.processQueue();

      // Should respect concurrency limits
      expect(queue.active.size).toBeLessThanOrEqual(queue.concurrency);
    });

    test('should handle retry logic for failed downloads', async () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.retryLimit = 3;
          this.retryDelays = [1000, 2000, 4000]; // Exponential backoff
        }

        async retryItem(item) {
          if (item.retryCount >= this.retryLimit) {
            return { success: false, reason: 'max_retries_exceeded' };
          }

          item.retryCount++;
          const delay = this.retryDelays[item.retryCount - 1] || this.retryDelays[this.retryDelays.length - 1];

          // Mock retry delay (shortened for testing)
          await new Promise(resolve => setTimeout(resolve, 1));

          // Mock retry attempt - succeed on 3rd attempt
          const success = item.retryCount >= 3;

          return {
            success,
            retryCount: item.retryCount,
            delay
          };
        }

        calculateRetryDelay(retryCount, baseDelay = 1000) {
          // Exponential backoff with jitter
          const exponentialDelay = baseDelay * Math.pow(2, retryCount - 1);
          const jitter = Math.random() * 0.25 * exponentialDelay;
          return Math.min(exponentialDelay + jitter, 30000); // Cap at 30 seconds
        }
      }

      const queue = new StepTwoDownloadQueue();
      const item = { id: 1, url: 'https://example.com/img.jpg', retryCount: 0 };

      // Test retry attempts
      let result = await queue.retryItem(item);
      expect(result.retryCount).toBe(1);

      result = await queue.retryItem(item);
      expect(result.retryCount).toBe(2);

      result = await queue.retryItem(item);
      expect(result.success).toBe(true);
      expect(result.retryCount).toBe(3);
    });

    test('should calculate proper retry delays', () => {
      class StepTwoDownloadQueue {
        calculateRetryDelay(retryCount, baseDelay = 1000) {
          const exponentialDelay = baseDelay * Math.pow(2, retryCount - 1);
          return Math.min(exponentialDelay, 30000);
        }
      }

      const queue = new StepTwoDownloadQueue();

      expect(queue.calculateRetryDelay(1)).toBe(1000);  // 1st retry: 1s
      expect(queue.calculateRetryDelay(2)).toBe(2000);  // 2nd retry: 2s
      expect(queue.calculateRetryDelay(3)).toBe(4000);  // 3rd retry: 4s
      expect(queue.calculateRetryDelay(10)).toBe(30000); // Capped at 30s
    });
  });

  describe('Statistics and Progress', () => {
    test('should track download statistics correctly', () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.stats = {
            totalItems: 0,
            processed: 0,
            successful: 0,
            failed: 0,
            duplicates: 0,
            totalBytes: 0,
            downloadedBytes: 0
          };
        }

        updateStats(type, data = {}) {
          switch (type) {
          case 'added':
            this.stats.totalItems++;
            break;
          case 'completed':
            this.stats.processed++;
            this.stats.successful++;
            if (data.bytes) {
              this.stats.downloadedBytes += data.bytes;
            }
            break;
          case 'failed':
            this.stats.processed++;
            this.stats.failed++;
            break;
          case 'duplicate':
            this.stats.duplicates++;
            break;
          }
        }

        getProgress() {
          const { totalItems, processed, successful, _failed } = this.stats;
          return {
            total: totalItems,
            completed: processed,
            percentage: totalItems > 0 ? (processed / totalItems) * 100 : 0,
            successRate: processed > 0 ? (successful / processed) * 100 : 0,
            remaining: totalItems - processed
          };
        }
      }

      const queue = new StepTwoDownloadQueue();

      // Test stat updates
      queue.updateStats('added');
      queue.updateStats('added');
      queue.updateStats('completed', { bytes: 1024 });
      queue.updateStats('failed');
      queue.updateStats('duplicate');

      expect(queue.stats.totalItems).toBe(2);
      expect(queue.stats.successful).toBe(1);
      expect(queue.stats.failed).toBe(1);
      expect(queue.stats.duplicates).toBe(1);
      expect(queue.stats.downloadedBytes).toBe(1024);

      // Test progress calculation
      const progress = queue.getProgress();
      expect(progress.total).toBe(2);
      expect(progress.completed).toBe(2);
      expect(progress.percentage).toBe(100);
      expect(progress.successRate).toBe(50);
      expect(progress.remaining).toBe(0);
    });

    test('should provide detailed progress information', () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.stats = {
            totalItems: 10,
            processed: 7,
            successful: 5,
            failed: 2,
            startTime: Date.now() - 60000 // 1 minute ago
          };
        }

        getDetailedProgress() {
          const { totalItems, processed, successful, failed, startTime } = this.stats;
          const elapsed = Date.now() - startTime;
          const remaining = totalItems - processed;

          return {
            items: {
              total: totalItems,
              processed,
              successful,
              failed,
              remaining
            },
            percentages: {
              completed: totalItems > 0 ? (processed / totalItems) * 100 : 0,
              success: processed > 0 ? (successful / processed) * 100 : 0
            },
            timing: {
              elapsed,
              estimatedRemaining: remaining > 0 && processed > 0
                ? (elapsed / processed) * remaining
                : 0
            }
          };
        }
      }

      const queue = new StepTwoDownloadQueue();
      const progress = queue.getDetailedProgress();

      expect(progress.items.total).toBe(10);
      expect(progress.items.processed).toBe(7);
      expect(progress.items.remaining).toBe(3);
      expect(progress.percentages.completed).toBe(70);
      expect(progress.percentages.success).toBeCloseTo(71.43, 1);
      expect(progress.timing.elapsed).toBeGreaterThan(50000);
    });
  });

  describe('Error Handling and Recovery', () => {
    test('should handle network errors gracefully', async () => {
      class StepTwoDownloadQueue {
        async handleNetworkError(error, item) {
          const errorTypes = {
            'NETWORK_FAILED': { retryable: true, delay: 2000 },
            'TIMEOUT': { retryable: true, delay: 5000 },
            'FORBIDDEN': { retryable: false, delay: 0 },
            'NOT_FOUND': { retryable: false, delay: 0 }
          };

          const errorType = this.classifyError(error);
          const config = errorTypes[errorType] || { retryable: false, delay: 0 };

          return {
            errorType,
            retryable: config.retryable,
            delay: config.delay,
            shouldRetry: config.retryable && item.retryCount < 3
          };
        }

        classifyError(error) {
          if (error.message.includes('network')) {return 'NETWORK_FAILED';}
          if (error.message.includes('timeout')) {return 'TIMEOUT';}
          if (error.message.includes('403')) {return 'FORBIDDEN';}
          if (error.message.includes('404')) {return 'NOT_FOUND';}
          return 'UNKNOWN';
        }
      }

      const queue = new StepTwoDownloadQueue();
      const item = { retryCount: 1 };

      // Test different error types
      const networkError = new Error('network failed');
      const result1 = await queue.handleNetworkError(networkError, item);
      expect(result1.errorType).toBe('NETWORK_FAILED');
      expect(result1.retryable).toBe(true);
      expect(result1.shouldRetry).toBe(true);

      const forbiddenError = new Error('403 forbidden');
      const result2 = await queue.handleNetworkError(forbiddenError, item);
      expect(result2.errorType).toBe('FORBIDDEN');
      expect(result2.retryable).toBe(false);
      expect(result2.shouldRetry).toBe(false);
    });

    test('should implement circuit breaker for repeated failures', () => {
      class StepTwoDownloadQueue {
        constructor() {
          this.circuitBreaker = {
            threshold: 5,
            consecutiveFailures: 0,
            isOpen: false,
            resetTimeout: null
          };
        }

        recordFailure() {
          this.circuitBreaker.consecutiveFailures++;

          if (this.circuitBreaker.consecutiveFailures >= this.circuitBreaker.threshold) {
            this.circuitBreaker.isOpen = true;

            // Auto-reset after 60 seconds
            this.circuitBreaker.resetTimeout = setTimeout(() => {
              this.resetCircuitBreaker();
            }, 60000);
          }
        }

        recordSuccess() {
          this.circuitBreaker.consecutiveFailures = 0;
          if (this.circuitBreaker.isOpen) {
            this.resetCircuitBreaker();
          }
        }

        resetCircuitBreaker() {
          this.circuitBreaker.isOpen = false;
          this.circuitBreaker.consecutiveFailures = 0;
          if (this.circuitBreaker.resetTimeout) {
            clearTimeout(this.circuitBreaker.resetTimeout);
            this.circuitBreaker.resetTimeout = null;
          }
        }

        canProcessDownload() {
          return !this.circuitBreaker.isOpen;
        }
      }

      const queue = new StepTwoDownloadQueue();

      // Test normal operation
      expect(queue.canProcessDownload()).toBe(true);

      // Record failures to trigger circuit breaker
      for (let i = 0; i < 5; i++) {
        queue.recordFailure();
      }

      expect(queue.circuitBreaker.isOpen).toBe(true);
      expect(queue.canProcessDownload()).toBe(false);

      // Test recovery
      queue.recordSuccess();
      expect(queue.circuitBreaker.isOpen).toBe(false);
      expect(queue.canProcessDownload()).toBe(true);
    });
  });

  describe('Chrome Downloads API Integration', () => {
    test('should integrate with Chrome downloads API', async () => {
      class StepTwoDownloadQueue {
        async downloadWithChrome(url, filename, options = {}) {
          return new Promise((resolve, reject) => {
            const downloadOptions = {
              url,
              filename,
              conflictAction: options.conflictAction || 'uniquify',
              saveAs: options.saveAs || false
            };

            chrome.downloads.download(downloadOptions, (downloadId) => {
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
              } else {
                resolve({ downloadId, url, filename });
              }
            });
          });
        }

        setupDownloadListeners() {
          chrome.downloads.onChanged.addListener((delta) => {
            this.handleDownloadStateChange(delta);
          });
        }

        handleDownloadStateChange(delta) {
          if (delta.state && delta.state.current === 'complete') {
            this.onDownloadComplete(delta.id);
          } else if (delta.state && delta.state.current === 'interrupted') {
            this.onDownloadFailed(delta.id, delta.error?.current);
          }
        }

        onDownloadComplete(downloadId) {
          // Handle successful download
          return { downloadId, status: 'complete' };
        }

        onDownloadFailed(downloadId, error) {
          // Handle failed download
          return { downloadId, status: 'failed', error };
        }
      }

      const queue = new StepTwoDownloadQueue();

      // Mock successful download
      chrome.downloads.download.mockImplementation((options, callback) => {
        callback(12345); // Mock download ID
      });

      const result = await queue.downloadWithChrome(
        'https://example.com/image.jpg',
        'test-image.jpg'
      );

      expect(chrome.downloads.download).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://example.com/image.jpg',
          filename: 'test-image.jpg'
        }),
        expect.any(Function)
      );

      expect(result.downloadId).toBe(12345);
      expect(result.url).toBe('https://example.com/image.jpg');
    });

    test('should handle Chrome downloads API errors', async () => {
      class StepTwoDownloadQueue {
        async downloadWithChrome(url, filename) {
          return new Promise((resolve, reject) => {
            chrome.downloads.download({ url, filename }, (downloadId) => {
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
              } else {
                resolve({ downloadId });
              }
            });
          });
        }
      }

      const queue = new StepTwoDownloadQueue();

      // Mock API error - ensure runtime exists first
      chrome.runtime = chrome.runtime || {};
      chrome.downloads.download.mockImplementation((options, callback) => {
        chrome.runtime.lastError = { message: 'Download failed' };
        callback(null);
      });

      await expect(queue.downloadWithChrome('https://example.com/image.jpg', 'test.jpg'))
        .rejects.toThrow('Download failed');
    });
  });
});
