import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

// Fixed, so the browser suite can wait on it, and one above core's, so both playgrounds can run
// at once. Loopback only: the browser in the Playwright image reaches it through the runner's
// connection, never over the network.
export const PLAYGROUND = { host: '127.0.0.1', port: 5181 }

// Names the tree a dev server serves, so the browser suite can tell its own server from one left
// running in another checkout. Added directly, so it runs before Vite's own middlewares.
const rootHeader: Plugin = {
  name: 'zellige-root-header',
  configureServer(server) {
    const root = server.config.root
    server.middlewares.use((_request, response, next) => {
      response.setHeader('x-zellige-root', root)
      next()
    })
  },
}

export default defineConfig({
  root: fileURLToPath(new URL('playground', import.meta.url)),
  plugins: [react(), rootHeader],
  server: { ...PLAYGROUND, strictPort: true },
})
