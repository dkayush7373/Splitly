import { preview } from 'vite'
const server = await preview({ preview: { port: 4173, host: '127.0.0.1', strictPort: true } })
try {
  process.env.TEST_URL = 'http://127.0.0.1:4173/'
  await import('./flows.mjs')
} finally {
  await server.close()
}
