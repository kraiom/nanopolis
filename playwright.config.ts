import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4180',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] }
  },
  webServer: [
    {
      command: 'npm run dev -- --bypass-lock --port 4180 --strictPort --host 127.0.0.1',
      port: 4180
    },
    { command: 'npm run preview -- --port 4181 --strictPort --host 127.0.0.1', port: 4181 }
  ]
})
