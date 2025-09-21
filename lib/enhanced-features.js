/**
 * Enhanced Export Features
 * Adds improved export capabilities to the existing system
 */

// Enhanced HTML export for gallery reports
function generateHTMLReport(data, options = {}) {
  const items = data.items || [];
  const summary = data.summary || {};

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>StepTwo Gallery Export Report</title>
    <style>
        @media print {
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
            .no-print { display: none; }
            .page-break { page-break-before: always; }
        }
        
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        
        .header {
            text-align: center;
            border-bottom: 2px solid #007cba;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }
        
        .stat-card {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
            border: 1px solid #dee2e6;
        }
        
        .stat-number {
            font-size: 24px;
            font-weight: bold;
            color: #007cba;
            display: block;
        }
        
        .stat-label {
            font-size: 12px;
            color: #6c757d;
            text-transform: uppercase;
        }
        
        .item-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 20px;
            margin-top: 30px;
        }
        
        .item-card {
            border: 1px solid #dee2e6;
            border-radius: 8px;
            overflow: hidden;
            background: white;
        }
        
        .item-image {
            width: 100%;
            height: 150px;
            object-fit: cover;
            background: #f8f9fa;
        }
        
        .item-info {
            padding: 15px;
        }
        
        .item-title {
            font-weight: bold;
            margin-bottom: 5px;
            font-size: 14px;
        }
        
        .item-url {
            font-size: 11px;
            color: #6c757d;
            word-break: break-all;
            margin-bottom: 5px;
        }
        
        .metadata-table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        
        .metadata-table th,
        .metadata-table td {
            border: 1px solid #dee2e6;
            padding: 8px 12px;
            text-align: left;
        }
        
        .metadata-table th {
            background: #f8f9fa;
            font-weight: bold;
        }
        
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #dee2e6;
            text-align: center;
            font-size: 12px;
            color: #6c757d;
        }
        
        @page {
            margin: 1in;
            @bottom-center {
                content: "Page " counter(page) " of " counter(pages);
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📊 StepTwo Gallery Export Report</h1>
        <p>Generated on ${new Date().toLocaleString()}</p>
    </div>

    <div class="stats-grid">
        <div class="stat-card">
            <span class="stat-number">${items.length}</span>
            <span class="stat-label">Total Items</span>
        </div>
        <div class="stat-card">
            <span class="stat-number">${summary.successful || items.length}</span>
            <span class="stat-label">Successful</span>
        </div>
        <div class="stat-card">
            <span class="stat-number">${summary.failed || 0}</span>
            <span class="stat-label">Failed</span>
        </div>
        <div class="stat-card">
            <span class="stat-number">${summary.duplicates || 0}</span>
            <span class="stat-label">Duplicates</span>
        </div>
    </div>

    <table class="metadata-table">
        <tr><th>Export Information</th><th>Value</th></tr>
        <tr><td>Source URL</td><td>${summary.sourceUrl || 'N/A'}</td></tr>
        <tr><td>Processing Time</td><td>${summary.totalProcessingTime || 'N/A'}</td></tr>
        <tr><td>Export Format</td><td>HTML Report</td></tr>
        <tr><td>User Agent</td><td>${navigator.userAgent}</td></tr>
    </table>

    ${data.errors && data.errors.length > 0 ? `
        <div class="page-break">
            <h2>❌ Errors Encountered</h2>
            <ul>
                ${data.errors.map(error => `<li>${error}</li>`).join('')}
            </ul>
        </div>
    ` : ''}

    <div class="page-break">
        <h2>🖼️ Extracted Items</h2>
        <div class="item-grid">
            ${items.slice(0, 100).map((item, index) => `
                <div class="item-card">
                    ${item.image ? `<img src="${item.image}" alt="${item.text || `Item ${index + 1}`}" class="item-image" onerror="this.style.display='none'">` : ''}
                    <div class="item-info">
                        <div class="item-title">${item.text || `Item ${index + 1}`}</div>
                        ${item.image ? `<div class="item-url">🖼️ ${item.image}</div>` : ''}
                        ${item.link ? `<div class="item-url">🔗 ${item.link}</div>` : ''}
                        ${item.enhanced?.qualityScore ? `<div class="item-url">Quality: ${item.enhanced.qualityScore}/100</div>` : ''}
                    </div>
                </div>
            `).join('')}
        </div>
        ${items.length > 100 ? `<p><em>Showing first 100 items of ${items.length} total. Export to other formats for complete data.</em></p>` : ''}
    </div>

    <div class="footer">
        <p>Generated by StepTwo Gallery Scraper v2.0</p>
        <p class="no-print">💡 Use your browser's Print feature to create a physical copy of this report</p>
    </div>

    <script class="no-print">
        // Add print button for convenience
        document.body.insertAdjacentHTML('afterbegin', 
            '<div style="position: fixed; top: 10px; right: 10px; z-index: 1000;" class="no-print">' +
            '<button onclick="window.print()" style="background: #007cba; color: white; border: none; padding: 10px 15px; border-radius: 5px; cursor: pointer;">🖨️ Print Report</button>' +
            '</div>'
        );
    </script>
</body>
</html>
  `;
}

// Enhanced error reporting system
class ErrorReportingSystem {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.info = [];
  }

  addError(message, context = {}) {
    this.errors.push({
      type: 'error',
      message,
      context,
      timestamp: Date.now(),
      stack: new Error().stack
    });
    console.error('🚨 StepTwo Error:', message, context);
  }

  addWarning(message, context = {}) {
    this.warnings.push({
      type: 'warning',
      message,
      context,
      timestamp: Date.now()
    });
    console.warn('⚠️ StepTwo Warning:', message, context);
  }

  addInfo(message, context = {}) {
    this.info.push({
      type: 'info',
      message,
      context,
      timestamp: Date.now()
    });
    console.log('ℹ️ StepTwo Info:', message, context);
  }

  getReport() {
    return {
      errors: this.errors,
      warnings: this.warnings,
      info: this.info,
      summary: {
        totalErrors: this.errors.length,
        totalWarnings: this.warnings.length,
        totalInfo: this.info.length,
        lastError: this.errors[this.errors.length - 1],
        lastWarning: this.warnings[this.warnings.length - 1]
      }
    };
  }

  clear() {
    this.errors = [];
    this.warnings = [];
    this.info = [];
  }

  // Get user-friendly error messages
  getUserFriendlyErrors() {
    return this.errors.map(error => {
      // Convert technical errors to user-friendly messages
      let friendlyMessage = error.message;

      if (friendlyMessage.includes('fetch')) {
        friendlyMessage = 'Failed to download content. Please check your internet connection.';
      } else if (friendlyMessage.includes('permission')) {
        friendlyMessage = 'Permission denied. Please check browser settings.';
      } else if (friendlyMessage.includes('selector')) {
        friendlyMessage = 'Could not find elements on the page. The page structure may have changed.';
      }

      return {
        ...error,
        friendlyMessage
      };
    });
  }
}

// Performance monitoring enhancements
class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.startTimes = new Map();
  }

  start(operation) {
    this.startTimes.set(operation, performance.now());
  }

  end(operation) {
    const startTime = this.startTimes.get(operation);
    if (startTime) {
      const duration = performance.now() - startTime;

      if (!this.metrics.has(operation)) {
        this.metrics.set(operation, {
          count: 0,
          totalTime: 0,
          minTime: Infinity,
          maxTime: 0,
          avgTime: 0
        });
      }

      const metric = this.metrics.get(operation);
      metric.count++;
      metric.totalTime += duration;
      metric.minTime = Math.min(metric.minTime, duration);
      metric.maxTime = Math.max(metric.maxTime, duration);
      metric.avgTime = metric.totalTime / metric.count;

      this.startTimes.delete(operation);
      return duration;
    }
    return 0;
  }

  getMetrics() {
    const result = {};
    for (const [operation, metrics] of this.metrics) {
      result[operation] = { ...metrics };
    }
    return result;
  }

  getReport() {
    const metrics = this.getMetrics();
    const totalOperations = Object.values(metrics).reduce((sum, m) => sum + m.count, 0);
    const totalTime = Object.values(metrics).reduce((sum, m) => sum + m.totalTime, 0);

    return {
      totalOperations,
      totalTime: Math.round(totalTime),
      averageOperationTime: totalOperations > 0 ? Math.round(totalTime / totalOperations) : 0,
      operations: metrics,
      slowestOperation: Object.entries(metrics).reduce((slowest, [name, metric]) =>
        metric.maxTime > (slowest?.maxTime || 0) ? { name, ...metric } : slowest, null
      )
    };
  }
}

// Export enhanced features globally for use in extension
if (typeof window !== 'undefined') {
  window.StepTwoEnhanced = {
    generateHTMLReport,
    ErrorReportingSystem,
    PerformanceMonitor
  };
}

// Export for background scripts
if (typeof self !== 'undefined') {
  self.StepTwoEnhanced = {
    generateHTMLReport,
    ErrorReportingSystem,
    PerformanceMonitor
  };
}
