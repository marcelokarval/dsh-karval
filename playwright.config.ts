import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { defineConfig } from '@playwright/test'

const executablePath = process.env.KARVAL_BROWSER_EXECUTABLE
export default defineConfig({
  testDir: './tests/e2e',
  reporter: 'list',
  workers: 1,
  timeout: 100_000,
  expect: { timeout: 30_000 },
  outputDir: join(tmpdir(), `dsh-karval-playwright-${process.pid}`),
  use: { browserName: 'chromium', ...(executablePath ? { launchOptions: { executablePath } } : { channel: 'chrome' }) },
})
