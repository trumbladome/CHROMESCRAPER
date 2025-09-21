#!/usr/bin/env node

/**
 * Chrome Web Store Preparation Script
 * Prepares the extension for Chrome Web Store submission
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class ChromeStorePrep {
  constructor() {
    this.issues = [];
    this.warnings = [];
    this.passed = [];
    this.rootDir = path.resolve(__dirname, '..');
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

  checkStoreRequirements() {
    this.log('\n📋 Checking Chrome Web Store requirements...');

    const manifestPath = path.join(this.rootDir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    // Check required fields for store
    if (manifest.name && manifest.name.length >= 3 && manifest.name.length <= 45) {
      this.addPassed(`Name "${manifest.name}" meets store requirements (${manifest.name.length} chars)`);
    } else {
      this.addIssue(`Name must be 3-45 characters (current: ${manifest.name?.length || 0})`);
    }

    if (manifest.description && manifest.description.length >= 10 && manifest.description.length <= 132) {
      this.addPassed(`Description meets store requirements (${manifest.description.length} chars)`);
    } else {
      this.addIssue(`Description must be 10-132 characters (current: ${manifest.description?.length || 0})`);
    }

    if (manifest.version && /^\d+\.\d+(\.\d+)?(\.\d+)?$/.test(manifest.version)) {
      this.addPassed(`Version format is valid: ${manifest.version}`);
    } else {
      this.addIssue(`Version format invalid: ${manifest.version}`);
    }

    // Check icons
    const requiredIcons = [16, 32, 48, 128];
    for (const size of requiredIcons) {
      const iconPath = manifest.icons?.[size];
      if (iconPath && fs.existsSync(path.join(this.rootDir, iconPath))) {
        this.addPassed(`Icon ${size}x${size} exists`);
      } else {
        this.addIssue(`Missing required icon: ${size}x${size}`);
      }
    }

    // Check permissions are reasonable
    const permissions = manifest.permissions || [];
    if (permissions.length <= 10) {
      this.addPassed(`Permission count reasonable: ${permissions.length}`);
    } else {
      this.addWarning(`High permission count may affect store approval: ${permissions.length}`);
    }

    // Check for overly broad permissions
    const broadPermissions = ['<all_urls>', 'http://*/*', 'https://*/*'];
    const hasBroadPermissions = manifest.host_permissions?.some(perm =>
      broadPermissions.includes(perm)
    );

    if (hasBroadPermissions) {
      this.addWarning('Extension requests broad host permissions - ensure this is justified');
    } else {
      this.addPassed('Host permissions are appropriately scoped');
    }
  }

  checkFileSize() {
    this.log('\n📦 Checking extension file sizes...');

    const checkSize = (filePath, maxSizeMB = 50) => {
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        const sizeMB = stats.size / (1024 * 1024);
        if (sizeMB <= maxSizeMB) {
          this.addPassed(`${path.basename(filePath)}: ${sizeMB.toFixed(2)}MB (within ${maxSizeMB}MB limit)`);
        } else {
          this.addIssue(`${path.basename(filePath)}: ${sizeMB.toFixed(2)}MB (exceeds ${maxSizeMB}MB limit)`);
        }
      }
    };

    // Check key files
    const filesToCheck = [
      'manifest.json',
      'background/service-worker-modern.js',
      'ui/popup.html',
      'content/scraper.js'
    ];

    filesToCheck.forEach(file => {
      checkSize(path.join(this.rootDir, file), 1); // 1MB limit for individual files
    });
  }

  checkCodeQuality() {
    this.log('\n🔧 Checking code quality for store submission...');

    // Check for console.log statements (should be minimal in production)
    const jsFiles = this.getJavaScriptFiles();
    let consoleLogCount = 0;

    jsFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      const matches = content.match(/console\.log/g);
      if (matches) {
        consoleLogCount += matches.length;
      }
    });

    if (consoleLogCount < 50) {
      this.addPassed(`Console log usage reasonable: ${consoleLogCount} instances`);
    } else {
      this.addWarning(`High console.log usage: ${consoleLogCount} instances - consider reducing for production`);
    }

    // Check for eval usage (security concern)
    let hasEval = false;
    jsFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('eval(') && !file.includes('chrome-store-prep.js')) {
        hasEval = true;
      }
    });

    if (!hasEval) {
      this.addPassed('No eval() usage detected');
    } else {
      this.addIssue('eval() usage detected - this may cause store rejection');
    }
  }

  getJavaScriptFiles() {
    const files = [];

    const scanDir = (dir) => {
      const items = fs.readdirSync(dir);
      items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory() &&
            !item.startsWith('.') &&
            item !== 'node_modules' &&
            item !== 'tests' &&
            !fullPath.includes('node_modules')) {
          scanDir(fullPath);
        } else if (item.endsWith('.js') && !fullPath.includes('node_modules')) {
          files.push(fullPath);
        }
      });
    };

    scanDir(this.rootDir);
    return files.filter(file =>
      !file.includes('node_modules') &&
      !file.includes('tests')
    );
  }

  generateStoreReport() {
    this.log('\n📊 Chrome Web Store Readiness Report:');
    this.log(`✅ Passed: ${this.passed.length}`);
    this.log(`⚠️  Warnings: ${this.warnings.length}`);
    this.log(`❌ Issues: ${this.issues.length}`);

    if (this.issues.length === 0) {
      this.log('\n🎉 Extension is ready for Chrome Web Store submission!', 'success');
      return true;
    } else {
      this.log('\n⚠️ Extension has issues that should be fixed before store submission.', 'warning');
      return false;
    }
  }

  run() {
    this.log('🚀 Chrome Web Store Preparation Check Starting...\n');

    this.checkStoreRequirements();
    this.checkFileSize();
    this.checkCodeQuality();

    return this.generateStoreReport();
  }
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChromeStorePrep;
}

// Auto-run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const prep = new ChromeStorePrep();
  const success = prep.run();
  process.exit(success ? 0 : 1);
}

export default ChromeStorePrep;
