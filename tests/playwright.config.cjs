// For npm run test:browser: uses the Chrome that's already installed
module.exports = {
  testDir: '.',
  testMatch: 'browser.spec.cjs',
  outputDir: './browser-results',
  timeout: 30000,
  use: { channel: 'chrome' },
}
