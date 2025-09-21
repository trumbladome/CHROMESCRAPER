// error-handling-system.js - Centralized error handling and reporting
// Production-grade error management for StepTwo Gallery Scraper

/**
 * Centralized Error Handling System
 * Provides unified error reporting, logging, and user feedback
 */
class ErrorHandlingSystem {
  constructor(options = {}) {
    this.options = {
      enableConsoleLogging: options.enableConsoleLogging !== false,
      enableUserNotifications: options.enableUserNotifications !== false,
      enableErrorReporting: options.enableErrorReporting !== false,
      maxErrorHistory: options.maxErrorHistory || 100,
      ...options
    };

    this.errorHistory = [];
    this.errorCounts = new Map();
    this.initialized = false;

    this.init();
  }

  init() {
    if (this.initialized) {
      return;
    }

    // Set up global error handlers
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        this.handleGlobalError(event.error, 'Global Error', {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        this.handleGlobalError(event.reason, 'Unhandled Promise Rejection', {
          promise: event.promise
        });
      });
    }

    this.initialized = true;
    this.log('✅ Error handling system initialized', 'info');
  }

  /**
   * Main error handling method
   * @param {Error|string} error - The error object or message
   * @param {string} context - Context where error occurred
   * @param {Object} metadata - Additional error metadata
   * @param {string} severity - Error severity: 'low', 'medium', 'high', 'critical'
   */
  handleError(error, context = 'Unknown', metadata = {}, severity = 'medium') {
    try {
      const errorInfo = this.normalizeError(error, context, metadata, severity);

      // Log the error
      if (this.options.enableConsoleLogging) {
        this.logError(errorInfo);
      }

      // Store in history
      this.addToHistory(errorInfo);

      // Count occurrences
      this.trackErrorFrequency(errorInfo);

      // Notify user if appropriate
      if (this.options.enableUserNotifications && this.shouldNotifyUser(errorInfo)) {
        this.notifyUser(errorInfo);
      }

      // Report to analytics if enabled
      if (this.options.enableErrorReporting) {
        this.reportError(errorInfo);
      }

      return errorInfo;
    } catch (handlingError) {
      // Fallback error handling
      console.error('❌ Error in error handling system:', handlingError);
      console.error('Original error:', error);
    }
  }

  /**
   * Handle global unhandled errors
   */
  handleGlobalError(error, type, details) {
    this.handleError(error, `Global: ${type}`, details, 'high');
  }

  /**
   * Normalize error into consistent format
   */
  normalizeError(error, context, metadata, severity) {
    const timestamp = new Date().toISOString();
    const id = this.generateErrorId();

    let message, stack, name;

    if (error instanceof Error) {
      message = error.message;
      stack = error.stack;
      name = error.name;
    } else if (typeof error === 'string') {
      message = error;
      name = 'CustomError';
    } else {
      message = String(error);
      name = 'UnknownError';
    }

    return {
      id,
      timestamp,
      message,
      stack,
      name,
      context,
      severity,
      metadata: {
        url: typeof window !== 'undefined' ? window.location?.href : 'N/A',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'N/A',
        ...metadata
      }
    };
  }

  /**
   * Generate unique error ID
   */
  generateErrorId() {
    return 'err_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5);
  }

  /**
   * Log error to console with appropriate formatting
   */
  logError(errorInfo) {
    const { severity, context, message, id } = errorInfo;

    const symbols = {
      low: '💡',
      medium: '⚠️',
      high: '❌',
      critical: '💥'
    };

    const symbol = symbols[severity] || '⚠️';

    console.group(`${symbol} [${severity.toUpperCase()}] ${context}`);
    console.error(`Message: ${message}`);
    console.error(`ID: ${id}`);
    console.error(`Time: ${errorInfo.timestamp}`);

    if (errorInfo.stack) {
      console.error('Stack:', errorInfo.stack);
    }

    if (Object.keys(errorInfo.metadata).length > 0) {
      console.error('Metadata:', errorInfo.metadata);
    }

    console.groupEnd();
  }

  /**
   * Add error to history
   */
  addToHistory(errorInfo) {
    this.errorHistory.unshift(errorInfo);

    // Maintain max history size
    if (this.errorHistory.length > this.options.maxErrorHistory) {
      this.errorHistory = this.errorHistory.slice(0, this.options.maxErrorHistory);
    }
  }

  /**
   * Track error frequency for pattern analysis
   */
  trackErrorFrequency(errorInfo) {
    const key = `${errorInfo.context}:${errorInfo.message}`;
    const current = this.errorCounts.get(key) || 0;
    this.errorCounts.set(key, current + 1);
  }

  /**
   * Determine if user should be notified
   */
  shouldNotifyUser(errorInfo) {
    // Only notify for high and critical errors
    if (!['high', 'critical'].includes(errorInfo.severity)) {
      return false;
    }

    // Don't spam user with repeated errors
    const key = `${errorInfo.context}:${errorInfo.message}`;
    const count = this.errorCounts.get(key) || 0;

    return count <= 3; // Only notify for first 3 occurrences
  }

  /**
   * Notify user about error
   */
  notifyUser(errorInfo) {
    try {
      const message = this.createUserFriendlyMessage(errorInfo);

      // Try Chrome extension notification first
      if (typeof chrome !== 'undefined' && chrome.notifications) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/48.png',
          title: 'StepTwo Gallery Scraper',
          message: message
        });
      } else if (typeof window !== 'undefined') {
        // Fallback to alert for testing
        console.warn('User notification:', message);
      }
    } catch (notificationError) {
      console.error('Failed to notify user:', notificationError);
    }
  }

  /**
   * Create user-friendly error message
   */
  createUserFriendlyMessage(errorInfo) {
    const contextMap = {
      'scraping': 'There was an issue while scraping images.',
      'download': 'Failed to download some images.',
      'export': 'Export operation encountered a problem.',
      'network': 'Network connection issue detected.',
      'permission': 'Permission denied for this operation.'
    };

    for (const [key, friendlyMessage] of Object.entries(contextMap)) {
      if (errorInfo.context.toLowerCase().includes(key)) {
        return `${friendlyMessage} Error ID: ${errorInfo.id}`;
      }
    }

    return `An error occurred in ${errorInfo.context}. Error ID: ${errorInfo.id}`;
  }

  /**
   * Report error to analytics (privacy-respecting)
   */
  reportError(errorInfo) {
    // Only report anonymized error data
    const anonymizedError = {
      context: errorInfo.context,
      severity: errorInfo.severity,
      errorType: errorInfo.name,
      timestamp: errorInfo.timestamp
      // Note: No personal data, URLs, or stack traces reported
    };

    console.log('📊 Error reported (anonymized):', anonymizedError);

    // In production, this would send to error tracking service
    // For now, just log for development purposes
  }

  /**
   * Get error statistics
   */
  getErrorStats() {
    const stats = {
      totalErrors: this.errorHistory.length,
      bySeverity: {},
      byContext: {},
      mostFrequent: [],
      recentErrors: this.errorHistory.slice(0, 10)
    };

    // Count by severity
    this.errorHistory.forEach(error => {
      stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1;
    });

    // Count by context
    this.errorHistory.forEach(error => {
      const context = error.context.split(':')[0]; // Get main context
      stats.byContext[context] = (stats.byContext[context] || 0) + 1;
    });

    // Most frequent errors
    const sortedFrequencies = Array.from(this.errorCounts.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);

    stats.mostFrequent = sortedFrequencies.map(([key, count]) => ({
      error: key,
      count
    }));

    return stats;
  }

  /**
   * Clear error history
   */
  clearHistory() {
    this.errorHistory = [];
    this.errorCounts.clear();
    this.log('🗑️ Error history cleared', 'info');
  }

  /**
   * Utility logging method
   */
  log(message, level = 'info') {
    if (this.options.enableConsoleLogging) {
      const symbols = {
        info: 'ℹ️',
        warn: '⚠️',
        error: '❌',
        success: '✅'
      };
      console.log(`${symbols[level] || 'ℹ️'} ${message}`);
    }
  }
}

// Global error handler instance
if (typeof window !== 'undefined' && !window.StepTwoErrorHandler) {
  window.StepTwoErrorHandler = new ErrorHandlingSystem();
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ErrorHandlingSystem;
}

// Export for ES modules
if (typeof window === 'undefined') {
  // Node.js environment, create instance
  global.StepTwoErrorHandler = new ErrorHandlingSystem();
}
