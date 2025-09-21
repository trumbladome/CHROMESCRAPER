// performance-monitoring-system.js - Production-grade performance tracking
// Comprehensive performance monitoring and optimization for StepTwo Gallery Scraper

/**
 * Performance Monitoring System
 * Tracks memory usage, network requests, operation timing, and optimization opportunities
 */
class PerformanceMonitoringSystem {
  constructor(options = {}) {
    this.options = {
      enableMemoryTracking: options.enableMemoryTracking !== false,
      enableNetworkTracking: options.enableNetworkTracking !== false,
      enableTimingTracking: options.enableTimingTracking !== false,
      enableOptimizationHints: options.enableOptimizationHints !== false,
      maxMetricsHistory: options.maxMetricsHistory || 1000,
      reportingInterval: options.reportingInterval || 30000, // 30 seconds
      ...options
    };

    this.metrics = {
      operations: new Map(),
      networkRequests: [],
      memorySnapshots: [],
      timingData: new Map(),
      warnings: []
    };

    this.activeOperations = new Map();
    this.networkObserver = null;
    this.initialized = false;

    this.init();
  }

  init() {
    if (this.initialized) {
      return;
    }

    try {
      if (this.options.enableMemoryTracking) {
        this.initMemoryTracking();
      }

      if (this.options.enableNetworkTracking) {
        this.initNetworkTracking();
      }

      if (this.options.enableTimingTracking) {
        this.initTimingTracking();
      }

      // Start periodic reporting
      this.startPeriodicReporting();

      this.initialized = true;
      this.log('✅ Performance monitoring system initialized', 'success');
    } catch (error) {
      this.log(`❌ Failed to initialize performance monitoring: ${error.message}`, 'error');
    }
  }

  /**
   * Initialize memory tracking
   */
  initMemoryTracking() {
    if (typeof performance !== 'undefined' && performance.memory) {
      this.captureMemorySnapshot('initialization');

      // Capture memory snapshots periodically
      setInterval(() => {
        this.captureMemorySnapshot('periodic');
      }, 10000); // Every 10 seconds
    } else {
      this.log('⚠️ Memory tracking not available in this environment', 'warn');
    }
  }

  /**
   * Initialize network request tracking
   */
  initNetworkTracking() {
    // Override fetch to track network requests
    if (typeof window !== 'undefined' && window.fetch) {
      const originalFetch = window.fetch;

      window.fetch = async (...args) => {
        const startTime = performance.now();
        const url = typeof args[0] === 'string' ? args[0] : args[0].url;

        try {
          const response = await originalFetch(...args);
          const endTime = performance.now();

          this.trackNetworkRequest({
            url,
            method: args[1]?.method || 'GET',
            status: response.status,
            duration: endTime - startTime,
            success: response.ok,
            timestamp: new Date().toISOString()
          });

          return response;
        } catch (error) {
          const endTime = performance.now();

          this.trackNetworkRequest({
            url,
            method: args[1]?.method || 'GET',
            duration: endTime - startTime,
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
          });

          throw error;
        }
      };
    }
  }

  /**
   * Initialize timing tracking using Performance API
   */
  initTimingTracking() {
    if (typeof performance !== 'undefined' && performance.mark) {
      this.log('✅ High-resolution timing available', 'info');
    } else {
      this.log('⚠️ High-resolution timing not available, using Date.now()', 'warn');
    }
  }

  /**
   * Start monitoring an operation
   * @param {string} operationId - Unique identifier for the operation
   * @param {string} operationType - Type of operation (scraping, download, export, etc.)
   * @param {Object} metadata - Additional metadata about the operation
   */
  startOperation(operationId, operationType, metadata = {}) {
    const startTime = this.getHighResolutionTime();

    const operation = {
      id: operationId,
      type: operationType,
      startTime,
      metadata,
      startMemory: this.getCurrentMemoryUsage(),
      timestamp: new Date().toISOString()
    };

    this.activeOperations.set(operationId, operation);

    if (performance.mark) {
      performance.mark(`operation-start-${operationId}`);
    }

    this.log(`🚀 Operation started: ${operationType} (${operationId})`, 'info');
    return operation;
  }

  /**
   * End monitoring an operation
   * @param {string} operationId - The operation identifier
   * @param {Object} result - Result data from the operation
   */
  endOperation(operationId, result = {}) {
    const operation = this.activeOperations.get(operationId);
    if (!operation) {
      this.log(`⚠️ Operation ${operationId} not found`, 'warn');
      return null;
    }

    const endTime = this.getHighResolutionTime();
    const duration = endTime - operation.startTime;
    const endMemory = this.getCurrentMemoryUsage();

    const completedOperation = {
      ...operation,
      endTime,
      duration,
      endMemory,
      memoryDelta: endMemory ? endMemory - (operation.startMemory || 0) : null,
      result,
      success: result.error ? false : true
    };

    // Store in metrics
    this.metrics.operations.set(operationId, completedOperation);
    this.activeOperations.delete(operationId);

    if (performance.mark && performance.measure) {
      performance.mark(`operation-end-${operationId}`);
      try {
        performance.measure(`operation-${operationId}`, `operation-start-${operationId}`, `operation-end-${operationId}`);
      } catch (error) {
        // Ignore measurement errors
      }
    }

    // Check for performance warnings
    this.checkPerformanceWarnings(completedOperation);

    this.log(`✅ Operation completed: ${operation.type} (${operationId}) - ${duration.toFixed(2)}ms`, 'success');
    return completedOperation;
  }

  /**
   * Track a network request
   */
  trackNetworkRequest(requestData) {
    this.metrics.networkRequests.push(requestData);

    // Maintain max history
    if (this.metrics.networkRequests.length > this.options.maxMetricsHistory) {
      this.metrics.networkRequests = this.metrics.networkRequests.slice(-this.options.maxMetricsHistory);
    }

    // Check for network performance issues
    if (requestData.duration > 5000) { // 5 seconds
      this.addWarning('slow-network', `Slow network request: ${requestData.url} took ${requestData.duration.toFixed(2)}ms`);
    }

    if (!requestData.success) {
      this.addWarning('network-failure', `Network request failed: ${requestData.url} - ${requestData.error || 'Unknown error'}`);
    }
  }

  /**
   * Capture memory snapshot
   */
  captureMemorySnapshot(reason = 'manual') {
    const memory = this.getCurrentMemoryUsage();
    if (!memory) {
      return null;
    }

    const snapshot = {
      timestamp: new Date().toISOString(),
      reason,
      ...memory
    };

    this.metrics.memorySnapshots.push(snapshot);

    // Maintain max history
    if (this.metrics.memorySnapshots.length > this.options.maxMetricsHistory) {
      this.metrics.memorySnapshots = this.metrics.memorySnapshots.slice(-this.options.maxMetricsHistory);
    }

    // Check for memory warnings
    if (memory.usedJSHeapSize > 100 * 1024 * 1024) { // 100MB
      this.addWarning('high-memory', `High memory usage: ${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`);
    }

    return snapshot;
  }

  /**
   * Get current memory usage
   */
  getCurrentMemoryUsage() {
    if (typeof performance !== 'undefined' && performance.memory) {
      return {
        usedJSHeapSize: performance.memory.usedJSHeapSize,
        totalJSHeapSize: performance.memory.totalJSHeapSize,
        jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
      };
    }
    return null;
  }

  /**
   * Get high-resolution time
   */
  getHighResolutionTime() {
    if (typeof performance !== 'undefined' && performance.now) {
      return performance.now();
    }
    return Date.now();
  }

  /**
   * Check for performance warnings
   */
  checkPerformanceWarnings(operation) {
    const { duration, type, memoryDelta } = operation;

    // Check for slow operations
    const slowThresholds = {
      'scraping': 10000,  // 10 seconds
      'download': 30000,  // 30 seconds
      'export': 5000,     // 5 seconds
      'default': 5000
    };

    const threshold = slowThresholds[type] || slowThresholds.default;
    if (duration > threshold) {
      this.addWarning('slow-operation', `Slow ${type} operation: ${duration.toFixed(2)}ms (threshold: ${threshold}ms)`);
    }

    // Check for memory leaks
    if (memoryDelta && memoryDelta > 50 * 1024 * 1024) { // 50MB increase
      this.addWarning('memory-leak', `Large memory increase during ${type}: ${(memoryDelta / 1024 / 1024).toFixed(2)}MB`);
    }
  }

  /**
   * Add a performance warning
   */
  addWarning(type, message) {
    const warning = {
      type,
      message,
      timestamp: new Date().toISOString()
    };

    this.metrics.warnings.push(warning);

    // Maintain max warnings
    if (this.metrics.warnings.length > 100) {
      this.metrics.warnings = this.metrics.warnings.slice(-100);
    }

    this.log(`⚠️ Performance warning: ${message}`, 'warn');
  }

  /**
   * Get comprehensive performance report
   */
  getPerformanceReport() {
    const now = new Date().toISOString();
    const operations = Array.from(this.metrics.operations.values());

    return {
      timestamp: now,
      summary: {
        totalOperations: operations.length,
        activeOperations: this.activeOperations.size,
        totalNetworkRequests: this.metrics.networkRequests.length,
        totalWarnings: this.metrics.warnings.length
      },
      operationStats: this.getOperationStatistics(operations),
      networkStats: this.getNetworkStatistics(),
      memoryStats: this.getMemoryStatistics(),
      recentWarnings: this.metrics.warnings.slice(-10),
      recommendations: this.getOptimizationRecommendations()
    };
  }

  /**
   * Get operation statistics
   */
  getOperationStatistics(operations) {
    if (operations.length === 0) {
      return null;
    }

    const byType = {};
    let totalDuration = 0;
    let successCount = 0;

    operations.forEach(op => {
      if (!byType[op.type]) {
        byType[op.type] = {
          count: 0,
          totalDuration: 0,
          avgDuration: 0,
          successRate: 0,
          successes: 0
        };
      }

      byType[op.type].count++;
      byType[op.type].totalDuration += op.duration;
      totalDuration += op.duration;

      if (op.success) {
        byType[op.type].successes++;
        successCount++;
      }
    });

    // Calculate averages and success rates
    Object.keys(byType).forEach(type => {
      const stats = byType[type];
      stats.avgDuration = stats.totalDuration / stats.count;
      stats.successRate = (stats.successes / stats.count) * 100;
    });

    return {
      byType,
      overall: {
        totalOperations: operations.length,
        avgDuration: totalDuration / operations.length,
        successRate: (successCount / operations.length) * 100
      }
    };
  }

  /**
   * Get network statistics
   */
  getNetworkStatistics() {
    const requests = this.metrics.networkRequests;
    if (requests.length === 0) {
      return null;
    }

    const successful = requests.filter(r => r.success);
    const failed = requests.filter(r => !r.success);
    const totalDuration = requests.reduce((sum, r) => sum + r.duration, 0);

    return {
      total: requests.length,
      successful: successful.length,
      failed: failed.length,
      successRate: (successful.length / requests.length) * 100,
      avgDuration: totalDuration / requests.length,
      slowRequests: requests.filter(r => r.duration > 5000).length
    };
  }

  /**
   * Get memory statistics
   */
  getMemoryStatistics() {
    const snapshots = this.metrics.memorySnapshots;
    if (snapshots.length === 0) {
      return null;
    }

    const latest = snapshots[snapshots.length - 1];
    const earliest = snapshots[0];

    return {
      current: latest,
      trend: {
        memoryIncrease: latest.usedJSHeapSize - earliest.usedJSHeapSize,
        samples: snapshots.length
      },
      peak: snapshots.reduce((max, s) => s.usedJSHeapSize > max.usedJSHeapSize ? s : max)
    };
  }

  /**
   * Get optimization recommendations
   */
  getOptimizationRecommendations() {
    const recommendations = [];
    const warnings = this.metrics.warnings;

    // Check for frequent slow operations
    const slowOps = warnings.filter(w => w.type === 'slow-operation').length;
    if (slowOps > 5) {
      recommendations.push({
        type: 'performance',
        message: 'Consider implementing operation batching or background processing',
        reason: `${slowOps} slow operations detected`
      });
    }

    // Check for memory issues
    const memoryWarnings = warnings.filter(w => w.type === 'memory-leak' || w.type === 'high-memory').length;
    if (memoryWarnings > 3) {
      recommendations.push({
        type: 'memory',
        message: 'Review memory management and consider implementing garbage collection triggers',
        reason: `${memoryWarnings} memory-related warnings`
      });
    }

    // Check for network issues
    const networkWarnings = warnings.filter(w => w.type === 'network-failure' || w.type === 'slow-network').length;
    if (networkWarnings > 10) {
      recommendations.push({
        type: 'network',
        message: 'Implement request retry logic and connection pooling',
        reason: `${networkWarnings} network-related issues`
      });
    }

    return recommendations;
  }

  /**
   * Start periodic reporting
   */
  startPeriodicReporting() {
    setInterval(() => {
      if (this.options.enableOptimizationHints) {
        const report = this.getPerformanceReport();
        this.log(`📊 Performance Summary - Operations: ${report.summary.totalOperations}, Warnings: ${report.summary.totalWarnings}`, 'info');

        if (report.recommendations.length > 0) {
          this.log(`💡 ${report.recommendations.length} optimization recommendations available`, 'info');
        }
      }
    }, this.options.reportingInterval);
  }

  /**
   * Clear all metrics
   */
  clearMetrics() {
    this.metrics.operations.clear();
    this.metrics.networkRequests = [];
    this.metrics.memorySnapshots = [];
    this.metrics.timingData.clear();
    this.metrics.warnings = [];
    this.log('🗑️ Performance metrics cleared', 'info');
  }

  /**
   * Utility logging method
   */
  log(message, level = 'info') {
    const symbols = {
      info: 'ℹ️',
      warn: '⚠️',
      error: '❌',
      success: '✅'
    };
    console.log(`${symbols[level] || 'ℹ️'} ${message}`);
  }
}

// Global performance monitor instance
if (typeof window !== 'undefined' && !window.StepTwoPerformanceMonitor) {
  window.StepTwoPerformanceMonitor = new PerformanceMonitoringSystem();
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PerformanceMonitoringSystem;
}

// Export for ES modules
if (typeof window === 'undefined') {
  // Node.js environment, create instance
  global.StepTwoPerformanceMonitor = new PerformanceMonitoringSystem();
}
