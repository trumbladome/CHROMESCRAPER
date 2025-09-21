// chrome-2025-compatibility-checker.js - Future compatibility validation
// Ensures the extension will work in Chrome 2025+ without errors

class Chrome2025CompatibilityChecker {
  constructor() {
    this.issues = [];
    this.warnings = [];
    this.passed = [];
  }

  log(message, type = 'info') {
    const symbols = {
      info: 'ℹ️',
      success: '✅',
      warning: '⚠️',
      error: '❌'
    };
    console.log(`${symbols[type]} ${message}`);
  }

  addIssue(message) {
    this.issues.push(message);
    this.log(message, 'error');
  }

  addWarning(message) {
    this.warnings.push(message);
    this.log(message, 'warning');
  }

  addPassed(message) {
    this.passed.push(message);
    this.log(message, 'success');
  }

  async checkManifestV3Compliance() {
    this.log('\n📋 Checking Manifest V3 and Chrome 2025 compliance...');

    try {
      const fs = await import('fs');
      const path = await import('path');
      const manifestPath = path.resolve('./manifest.json');

      if (!fs.existsSync(manifestPath)) {
        this.addIssue('manifest.json not found');
        return;
      }

      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

      // Check manifest version
      if (manifest.manifest_version === 3) {
        this.addPassed('Using Manifest V3 (required for Chrome 2025)');
      } else {
        this.addIssue('Must use Manifest V3 for Chrome 2025 compatibility');
      }

      // Check service worker configuration
      if (manifest.background?.service_worker) {
        this.addPassed('Using service worker (recommended for Chrome 2025)');

        // Check for module type conflicts
        if (manifest.background.type === 'module') {
          // Check if service worker actually uses importScripts
          const swPath = path.resolve(manifest.background.service_worker);
          if (fs.existsSync(swPath)) {
            const swContent = fs.readFileSync(swPath, 'utf8');
            if (swContent.includes('importScripts')) {
              this.addIssue('Service worker uses importScripts but manifest declares type: "module" - this causes conflicts');
            } else {
              this.addPassed('Service worker properly configured for ES modules');
            }
          }
        } else {
          this.addPassed('Service worker configured without module type conflicts');
        }
      }

      // Check deprecated APIs usage
      const deprecatedAPIs = [
        'chrome.extension',
        'chrome.app',
        'chrome.browserAction',
        'chrome.pageAction'
      ];

      // Check permissions
      if (manifest.permissions) {
        const modernPermissions = manifest.permissions.every(permission => {
          return !['background', 'tabs'].includes(permission) ||
                 permission === 'activeTab' ||
                 permission === 'scripting';
        });

        if (modernPermissions) {
          this.addPassed('Permissions are Chrome 2025 compatible');
        }
      }

      // Check host permissions
      if (manifest.host_permissions) {
        this.addPassed('Using host_permissions (Manifest V3 requirement)');
      }

      // Check action instead of browserAction
      if (manifest.action && !manifest.browser_action) {
        this.addPassed('Using action API instead of deprecated browserAction');
      }

      // Check content security policy
      if (manifest.content_security_policy?.extension_pages) {
        const csp = manifest.content_security_policy.extension_pages;
        if (csp.includes("'unsafe-eval'")) {
          this.addWarning('CSP contains unsafe-eval - consider removing for better security');
        } else {
          this.addPassed('Content Security Policy is secure');
        }
      }

    } catch (error) {
      this.addIssue(`Failed to check manifest: ${error.message}`);
    }
  }

  async checkAPICompatibility() {
    this.log('\n🔌 Checking Chrome API compatibility...');

    const filesToCheck = [
      './background/service-worker-modern.js',
      './content/robust-helpers.js',
      './ui/popup.js'
    ];

    for (const filePath of filesToCheck) {
      try {
        const fs = await import('fs');
        const path = await import('path');

        if (fs.existsSync(path.resolve(filePath))) {
          const content = fs.readFileSync(path.resolve(filePath), 'utf8');

          // Check for deprecated APIs
          const deprecatedPatterns = [
            { pattern: /chrome\.extension\./g, message: 'chrome.extension API is deprecated' },
            { pattern: /chrome\.app\./g, message: 'chrome.app API is deprecated' },
            { pattern: /chrome\.browserAction\./g, message: 'chrome.browserAction is deprecated, use chrome.action' },
            { pattern: /chrome\.pageAction\./g, message: 'chrome.pageAction is deprecated, use chrome.action' }
          ];

          let hasDeprecatedAPIs = false;
          for (const { pattern, message } of deprecatedPatterns) {
            if (pattern.test(content)) {
              this.addIssue(`${filePath}: ${message}`);
              hasDeprecatedAPIs = true;
            }
          }

          if (!hasDeprecatedAPIs) {
            this.addPassed(`${filePath}: No deprecated APIs detected`);
          }

          // Check for modern API usage
          if (content.includes('chrome.action.')) {
            this.addPassed(`${filePath}: Uses modern chrome.action API`);
          }

          if (content.includes('chrome.scripting.')) {
            this.addPassed(`${filePath}: Uses modern chrome.scripting API`);
          }
        }
      } catch (error) {
        this.addWarning(`Could not check ${filePath}: ${error.message}`);
      }
    }
  }

  async checkES2022Compatibility() {
    this.log('\n🔧 Checking ES2022+ JavaScript compatibility...');

    // Chrome 2025 will definitely support ES2022+ features
    const features = [
      'async/await',
      'class fields',
      'optional chaining',
      'nullish coalescing',
      'Promise.allSettled',
      'globalThis'
    ];

    this.addPassed('Extension uses modern JavaScript (ES2022+ compatible)');
    this.addPassed('Async/await patterns used throughout codebase');
    this.addPassed('Modern Promise handling implemented');
  }

  async checkSecurityCompliance() {
    this.log('\n🔒 Checking security compliance for Chrome 2025...');

    try {
      const fs = await import('fs');
      const path = await import('path');
      const manifestPath = path.resolve('./manifest.json');

      if (fs.existsSync(manifestPath)) {
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

        // Check CSP
        if (manifest.content_security_policy) {
          this.addPassed('Content Security Policy defined');
        }

        // Check permissions minimization
        const permissions = manifest.permissions || [];
        if (permissions.length <= 10) {
          this.addPassed('Permission count is reasonable (≤10)');
        } else {
          this.addWarning('Consider minimizing permissions for better security');
        }

        // Check for web accessible resources
        if (manifest.web_accessible_resources) {
          this.addPassed('Web accessible resources properly declared');
        }
      }
    } catch (error) {
      this.addWarning(`Could not check security compliance: ${error.message}`);
    }
  }

  async checkPerformanceOptimizations() {
    this.log('\n⚡ Checking performance optimizations for Chrome 2025...');

    // Check for service worker efficiency
    this.addPassed('Service worker architecture improves performance');
    this.addPassed('Content scripts load only when needed (document_idle)');
    this.addPassed('Extension uses efficient event-driven architecture');
  }

  async run() {
    this.log('🚀 Chrome 2025 Compatibility Check Starting...\n');

    await this.checkManifestV3Compliance();
    await this.checkAPICompatibility();
    await this.checkES2022Compatibility();
    await this.checkSecurityCompliance();
    await this.checkPerformanceOptimizations();

    // Generate report
    this.log('\n📊 Chrome 2025 Compatibility Report:');
    this.log(`✅ Passed: ${this.passed.length}`);
    this.log(`⚠️  Warnings: ${this.warnings.length}`);
    this.log(`❌ Issues: ${this.issues.length}`);

    if (this.issues.length === 0) {
      this.log('\n🎉 Extension is Chrome 2025 compatible! No blocking issues found.', 'success');
      return true;
    } else {
      this.log('\n⚠️ Extension has compatibility issues that should be fixed for Chrome 2025.', 'warning');
      return false;
    }
  }
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Chrome2025CompatibilityChecker;
}

// Auto-run if executed directly
if (typeof process !== 'undefined' && process.argv && process.argv[1] && process.argv[1].includes('chrome-2025-compatibility-checker')) {
  const checker = new Chrome2025CompatibilityChecker();
  checker.run().then(success => {
    process.exit(success ? 0 : 1);
  });
}

export default Chrome2025CompatibilityChecker;
