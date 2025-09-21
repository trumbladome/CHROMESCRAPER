#!/usr/bin/env node

/**
 * Extension Packaging Script
 * Creates a distributable ZIP package of the Chrome extension
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

// Handle import.meta.url for Jest compatibility
let __filename, __dirname;
if (typeof import.meta !== 'undefined' && import.meta.url) {
  __filename = fileURLToPath(import.meta.url);
  __dirname = path.dirname(__filename);
} else {
  // Fallback for Jest environment
  __filename = 'package-extension.js';
  __dirname = path.join(process.cwd(), 'scripts');
}

class ExtensionPackager {
  constructor() {
    this.baseDir = path.join(__dirname, '..');
    this.distDir = path.join(this.baseDir, 'dist');
    this.packageName = 'steptwo-gallery-scraper';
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

  ensureDistDirectory() {
    if (!fs.existsSync(this.distDir)) {
      fs.mkdirSync(this.distDir, { recursive: true });
      this.log('Created dist/ directory');
    }
  }

  getVersion() {
    try {
      const packageJson = JSON.parse(fs.readFileSync(path.join(this.baseDir, 'package.json'), 'utf8'));
      return packageJson.version;
    } catch (error) {
      this.log('Could not read version from package.json, using default', 'warning');
      return '2.0.0';
    }
  }

  copyExtensionFiles() {
    this.log('📁 Copying extension files...');

    const filesToCopy = [
      'manifest.json',
      'README.md',
      'background/',
      'content/',
      'ui/',
      'icons/',
      'lib/',
      'workers/',
      'profiles.json',
      'changelog.json'
    ];

    const tempDir = path.join(this.distDir, 'temp');
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tempDir, { recursive: true });

    filesToCopy.forEach(item => {
      const sourcePath = path.join(this.baseDir, item);
      const destPath = path.join(tempDir, item);

      if (fs.existsSync(sourcePath)) {
        const stat = fs.statSync(sourcePath);
        if (stat.isDirectory()) {
          this.copyDirectory(sourcePath, destPath);
          this.log(`Copied directory: ${item}`);
        } else {
          fs.copyFileSync(sourcePath, destPath);
          this.log(`Copied file: ${item}`);
        }
      } else {
        this.log(`Skipped missing item: ${item}`, 'warning');
      }
    });

    return tempDir;
  }

  copyDirectory(source, destination) {
    if (!fs.existsSync(destination)) {
      fs.mkdirSync(destination, { recursive: true });
    }

    const files = fs.readdirSync(source);
    files.forEach(file => {
      const sourcePath = path.join(source, file);
      const destPath = path.join(destination, file);
      const stat = fs.statSync(sourcePath);

      if (stat.isDirectory()) {
        this.copyDirectory(sourcePath, destPath);
      } else {
        fs.copyFileSync(sourcePath, destPath);
      }
    });
  }

  createZipPackage(tempDir) {
    const version = this.getVersion();
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const zipFileName = `${this.packageName}-v${version}-${timestamp}.zip`;
    const zipPath = path.join(this.distDir, zipFileName);

    this.log('📦 Creating ZIP package...');

    try {
      // Use native zip command if available
      execSync(`cd "${tempDir}" && zip -r "${zipPath}" . -x "*.DS_Store" "*.git*"`, { stdio: 'inherit' });
      this.log(`Package created: ${zipFileName}`, 'success');
    } catch (error) {
      this.log('Native zip command failed, trying alternative method...', 'warning');

      // Fallback method (would require additional npm package)
      this.log('Please install a zip utility or use manual zip creation', 'error');
      this.log(`Files prepared in: ${tempDir}`);
      return false;
    }

    // Clean up temp directory
    fs.rmSync(tempDir, { recursive: true, force: true });

    return zipPath;
  }

  validatePackage(zipPath) {
    this.log('🔍 Validating package...');

    const stats = fs.statSync(zipPath);
    const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);

    this.log(`Package size: ${sizeInMB} MB`);

    if (stats.size > 50 * 1024 * 1024) { // 50MB limit for Chrome Web Store
      this.log('Warning: Package size exceeds Chrome Web Store limit (50MB)', 'warning');
    }

    return true;
  }

  async run() {
    this.log('📦 Starting StepTwo Extension Packaging...\n');

    try {
      // Validate extension first
      this.log('Running validation...');
      const { default: ExtensionValidator } = await import('./validate-extension.js');
      const validator = new ExtensionValidator();
      const isValid = validator.run();

      if (!isValid) {
        this.log('Extension validation failed. Please fix issues before packaging.', 'error');
        return false;
      }

      this.ensureDistDirectory();
      const tempDir = this.copyExtensionFiles();
      const zipPath = this.createZipPackage(tempDir);

      if (zipPath) {
        this.validatePackage(zipPath);
        this.log('\n🎉 Extension packaged successfully!', 'success');
        this.log(`📁 Package location: ${zipPath}`);
        this.log('📤 Ready for Chrome Web Store upload or manual installation');
        return true;
      }

      return false;

    } catch (error) {
      this.log(`Packaging failed: ${error.message}`, 'error');
      return false;
    }
  }
}

// Run packaging if script is executed directly
if (typeof import.meta !== 'undefined' && import.meta.url && import.meta.url === `file://${process.argv[1]}`) {
  const packager = new ExtensionPackager();
  packager.run().then(success => {
    process.exit(success ? 0 : 1);
  }).catch(error => {
    console.error('Packaging failed:', error);
    process.exit(1);
  });
}

export default ExtensionPackager;
