import { defineConfig, devices } from '@playwright/test'

const PORT = 3200

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, ...devices['iPhone 13'], browserName: 'chromium', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    // dados só em memória: o E2E nunca altera .mock-data/store.json
    env: {
      MOCK_PERSIST: 'memory',
      MOCK_NOW: '2026-12-05T12:00:00-03:00',
      SESSION_SECRET: 'e2e-secret-e2e-secret-e2e-secret',
      SUPERADMIN_EMAIL: 'root@e2e.test',
      SUPERADMIN_PASSWORD: 'e2e-password-123',
      SUPERADMIN_NAME: 'Root E2E',
    },
  },
})
