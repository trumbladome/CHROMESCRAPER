export default {
  // Test environment
  testEnvironment: 'jsdom',

  // Test file patterns
  testMatch: [
    '**/tests/**/*.test.js',
    '**/__tests__/**/*.js',
    '**/?(*.)+(spec|test).js'
  ],

  // Setup files
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],

  // Coverage configuration
  collectCoverageFrom: [
    'content/**/*.js',
    'background/**/*.js',
    'ui/**/*.js',
    'lib/**/*.js',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/*.min.js'
  ],

  // Coverage thresholds (relaxed for initial deployment)
  coverageThreshold: {
    global: {
      branches: 40,
      functions: 40,
      lines: 40,
      statements: 40
    }
  },

  // Module name mapping for Chrome extension APIs
  moduleNameMapper: {
    '^chrome-extension://': '<rootDir>/tests/__mocks__/chrome-extension-mock.js'
  },

  // Transform files with babel for ES modules
  transform: {
    '^.+\\.js$': ['babel-jest', { presets: [['@babel/preset-env', { targets: { node: 'current' } }]] }]
  },

  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/tmp/'
  ],

  // Verbose output
  verbose: true,

  // Timeout for tests
  testTimeout: 10000
};
