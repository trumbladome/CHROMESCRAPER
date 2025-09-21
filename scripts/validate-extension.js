#!/usr/bin/env node

/**
 * Extension Validation Script
 * Validates the Chrome extension structure and identifies issues
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Handle import.meta.url for Jest compatibility
let __filename, __dirname;
if (typeof import.meta !== 'undefined' && import.meta.url) {
  __filename = fileURLToPath(import.meta.url);
  __dirname = path.dirname(__filename);
} else {
  // Fallback for Jest environment
  __filename = 'validate-extension.js';
  __dirname = path.join(process.cwd(), 'scripts');
}

class ExtensionValidator {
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

  fileExists(filePath) {
    return fs.existsSync(path.join(__dirname, '..', filePath));
  }

  validateManifest() {
    this.log('\n📋 Validating manifest.json...');

    const manifestPath = path.join(__dirname, '..', 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      this.addIssue('manifest.json not found');
      return;
    }

    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

      // Check required fields
      const requiredFields = ['manifest_version', 'name', 'version'];
      requiredFields.forEach(field => {
        if (manifest[field]) {
          this.addPassed(`manifest.${field} is present`);
        } else {
          this.addIssue(`manifest.${field} is missing`);
        }
      });

      // Check manifest version
      if (manifest.manifest_version === 3) {
        this.addPassed('Using Manifest V3');
      } else {
        this.addWarning('Not using Manifest V3');
      }

      // Check icons
      if (manifest.icons) {
        Object.entries(manifest.icons).forEach(([size, iconPath]) => {
          if (this.fileExists(iconPath)) {
            this.addPassed(`Icon ${size}x${size} exists at ${iconPath}`);
          } else {
            this.addIssue(`Icon ${size}x${size} missing at ${iconPath}`);
          }
        });
      }

      // Check content scripts
      if (manifest.content_scripts) {
        manifest.content_scripts.forEach((script, index) => {
          script.js.forEach(jsFile => {
            if (this.fileExists(jsFile)) {
              this.addPassed(`Content script ${jsFile} exists`);
            } else {
              this.addIssue(`Content script ${jsFile} missing`);
            }
          });
        });
      }

      // Check background script
      if (manifest.background?.service_worker) {
        if (this.fileExists(manifest.background.service_worker)) {
          this.addPassed(`Service worker ${manifest.background.service_worker} exists`);
        } else {
          this.addIssue(`Service worker ${manifest.background.service_worker} missing`);
        }
      }

      // Check popup
      if (manifest.action?.default_popup) {
        if (this.fileExists(manifest.action.default_popup)) {
          this.addPassed(`Popup ${manifest.action.default_popup} exists`);
        } else {
          this.addIssue(`Popup ${manifest.action.default_popup} missing`);
        }
      }

    } catch (error) {
      this.addIssue(`Failed to parse manifest.json: ${error.message}`);
    }
  }

  validateFileStructure() {
    this.log('\n📁 Validating file structure...');

    const expectedDirectories = ['background', 'content', 'ui', 'icons', 'lib'];
    expectedDirectories.forEach(dir => {
      if (this.fileExists(dir)) {
        this.addPassed(`Directory ${dir}/ exists`);
      } else {
        this.addWarning(`Directory ${dir}/ missing`);
      }
    });

    const expectedFiles = ['README.md', 'package.json'];
    expectedFiles.forEach(file => {
      if (this.fileExists(file)) {
        this.addPassed(`File ${file} exists`);
      } else {
        this.addWarning(`File ${file} missing`);
      }
    });
  }

  generateReport() {
    this.log('\n📊 Validation Report:');
    this.log(`✅ Passed: ${this.passed.length}`);
    this.log(`⚠️  Warnings: ${this.warnings.length}`);
    this.log(`❌ Issues: ${this.issues.length}`);

    if (this.issues.length === 0) {
      this.log('\n🎉 Extension validation passed! Ready for testing.');
      return true;
    } else {
      this.log('\n🚨 Extension has issues that need to be fixed:');
      this.issues.forEach(issue => this.log(`  - ${issue}`));
      return false;
    }
  }

  run() {
    this.log('🔍 Starting StepTwo Extension Validation...\n');

    this.validateManifest();
    this.validateFileStructure();

    return this.generateReport();
  }
}

// Run validation if script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const validator = new ExtensionValidator();
  const success = validator.run();
  process.exit(success ? 0 : 1);
}

export default ExtensionValidator;
