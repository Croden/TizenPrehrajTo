const config = require('./playwright.config');
module.exports = { ...config, testMatch: 'performance.js', workers: 1, outputDir: '.test-results-perf' };
