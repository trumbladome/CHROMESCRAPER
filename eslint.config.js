import js from '@eslint/js';
import globals from 'globals';

export default [
  // Base configuration
  js.configs.recommended,

  // Configuration for all JavaScript files
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module', // Changed from 'script' to 'module' to support ES modules
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        ...globals.node,
        // Chrome extension APIs
        chrome: 'readonly',
        // Test globals
        jest: 'readonly',
        describe: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly'
      }
    },
    rules: {
      // Possible errors
      'no-console': 'off', // Allow console.log in extension development
      'no-unused-vars': ['error', {
        'argsIgnorePattern': '^_',
        'varsIgnorePattern': '^_'
      }],
      'no-undef': 'error',

      // Best practices
      'eqeqeq': ['error', 'always'],
      'curly': ['error', 'all'],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',

      // Style
      'indent': ['error', 2],
      'quotes': ['error', 'single', { 'avoidEscape': true }],
      'semi': ['error', 'always'],
      'comma-trailing': 'off',
      'no-trailing-spaces': 'error',
      'eol-last': 'error',

      // ES6+
      'prefer-const': 'error',
      'no-var': 'error',
      'arrow-spacing': 'error'
    }
  },

  // Configuration for content scripts (legacy browser scripts)
  {
    files: ['content/**/*.js'],
    languageOptions: {
      sourceType: 'script', // Content scripts are loaded as scripts, not modules
      globals: {
        ...globals.browser,
        // Content script specific globals
        window: 'readonly',
        document: 'readonly',
        chrome: 'readonly'
      }
    },
    rules: {
      // Content scripts can use DOM APIs
      'no-global-assign': 'error'
    }
  },

  // Configuration for background scripts (service workers)
  {
    files: ['background/**/*.js'],
    languageOptions: {
      sourceType: 'script', // Background scripts are loaded as scripts in manifest
      globals: {
        ...globals.webextensions,
        chrome: 'readonly',
        self: 'readonly',
        importScripts: 'readonly',
        // External libraries that are loaded via importScripts
        XLSX: 'readonly',
        JSZip: 'readonly',
        Papa: 'readonly',
        // Utility classes defined in other background scripts
        // Note: Some classes are defined locally and don't need global declarations
        // Additional background script globals
        detectSiteProfile: 'readonly',
        mergeWithUserSettings: 'readonly',
        getProfileList: 'readonly',
        UNIVERSAL_SELECTORS: 'readonly',
        previewMask: 'readonly',
        getAvailableTokens: 'readonly'
      }
    },
    rules: {
      // Background scripts are service workers
      'no-restricted-globals': ['error', 'window', 'document']
    }
  },

  // Configuration for specific background scripts that use cross-file classes
  {
    files: ['background/service-worker-modern.js', 'background/download-queue.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.webextensions,
        chrome: 'readonly',
        self: 'readonly',
        importScripts: 'readonly',
        XLSX: 'readonly',
        JSZip: 'readonly',
        Papa: 'readonly',
        // Classes defined in other background scripts
        StepTwoUtils: 'readonly',
        DownloadQueue: 'readonly',
        AdvancedExportSystem: 'readonly',
        detectSiteProfile: 'readonly',
        mergeWithUserSettings: 'readonly',
        getProfileList: 'readonly',
        UNIVERSAL_SELECTORS: 'readonly',
        previewMask: 'readonly',
        getAvailableTokens: 'readonly'
      }
    },
    rules: {
      'no-restricted-globals': ['error', 'window', 'document']
    }
  },

  // Configuration for UI scripts
  {
    files: ['ui/**/*.js'],
    languageOptions: {
      sourceType: 'script', // UI scripts are loaded in HTML pages as scripts
      globals: {
        ...globals.browser,
        chrome: 'readonly'
      }
    }
  },

  // Configuration for test files
  {
    files: ['tests/**/*.js', '**/*.test.js', '**/*.spec.js'],
    languageOptions: {
      sourceType: 'module', // Test files use ES modules
      globals: {
        ...globals.jest,
        ...globals.node
      }
    },
    rules: {
      // Test files can be more relaxed
      'no-unused-expressions': 'off',
      'max-lines-per-function': 'off'
    }
  },

  // Configuration for Node.js scripts (ES modules)
  {
    files: ['scripts/**/*.js', 'server.js', '*.config.js'],
    languageOptions: {
      sourceType: 'module', // Node.js scripts use ES modules
      globals: {
        ...globals.node
      }
    },
    rules: {
      // Node.js scripts
      'no-process-exit': 'off'
    }
  },

  // Ignore patterns
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'lib/**/*.min.js',
      'lib/xlsx.full.min.js', // Specifically ignore minified libraries
      'lib/jszip.min.js',
      'lib/papaparse.min.js',
      'lib/vue.global.prod.js', // Third-party Vue.js file
      '**/*.min.js',
      'coverage/**',
      'tmp/**',
      '.git/**'
    ]
  }
];
