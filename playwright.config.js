const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests',
  testMatch: 'test_*.js',
  outputDir: '.test-results',
  fullyParallel: true,
  workers: 4,
  timeout: 60000,
  reporter: 'list',
  use: {
    launchOptions: { executablePath: process.env.CHROME || '/usr/bin/google-chrome',
      args: ['--disable-features=BackForwardCache'] },
  },
});
