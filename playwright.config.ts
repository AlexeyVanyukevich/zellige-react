import { defineConfig, devices } from '@playwright/test'
import { createServer } from 'node:net'

// One port for the whole run: the runner and every worker read it from the environment. A free
// one is asked of the system each run, so no server left running elsewhere can answer for it.
async function freePort(): Promise<number> {
  const server = createServer()
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  await new Promise<void>((resolve) => server.close(() => resolve()))
  if (address === null || typeof address === 'string') throw new Error('No loopback port')
  return address.port
}

const port = process.env.ZELLIGE_PLAYGROUND_PORT ?? String(await freePort())
process.env.ZELLIGE_PLAYGROUND_PORT = port
const playground = `http://127.0.0.1:${port}`

// Set by `./run test`: the browsers then run in the Playwright image, and `<loopback>` sends
// their requests for the playground back through this runner to the host.
const browsers = process.env.ZELLIGE_BROWSER_WS

export default defineConfig({
  testDir: './tests/ui',
  testMatch: '**/*.spec.ts',
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: playground,
    trace: 'retain-on-failure',
    ...(browsers ? { connectOptions: { wsEndpoint: browsers, exposeNetwork: '<loopback>' } } : {}),
  },
  projects: [
    { name: 'chromium', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', testDir: './tests/ui', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    // Vite refuses a second dev server on one project, so an open `./run dev` would stop the suite.
    command: `npx vite --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
    url: playground,
    reuseExistingServer: false,
  },
})
