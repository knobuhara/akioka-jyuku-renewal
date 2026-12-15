import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { readdir, readFile } from 'node:fs/promises'
import { basename, extname, resolve } from 'node:path'

const heroDirectory = resolve(process.cwd(), 'resource', 'hero')
const imageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg'])

function newsFilesPlugin(): Plugin {
  const newsDirectory = resolve(process.cwd(), 'news')

  return {
    name: 'news-files',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url?.startsWith('/news-data/')) {
          req.url = `/news/${req.url.slice('/news-data/'.length)}`
        }
        next()
      })
    },
    async generateBundle() {
      const addFiles = async (directory: string, prefix: string): Promise<void> => {
        const entries = await readdir(directory, { withFileTypes: true })
        for (const entry of entries) {
          const path = resolve(directory, entry.name)
          const name = `${prefix}${entry.name}`
          if (entry.isDirectory()) {
            await addFiles(path, `${name}/`)
          } else if (entry.isFile()) {
            this.emitFile({ type: 'asset', fileName: `news-data/${name}`, source: await readFile(path) })
          }
        }
      }

      await addFiles(newsDirectory, '')
    }
  }
}

const heroImagePlugin = {
  name: 'hero-image-directory',
  configureServer(server: any) {
    server.middlewares.use(async (req: any, res: any, next: () => void) => {
      const pathname = decodeURIComponent((req.url || '').split('?')[0])

      if (pathname === '/resource/hero-manifest.json') {
        try {
          const entries = await readdir(heroDirectory, { withFileTypes: true })
          const names = entries
            .filter((entry) => entry.isFile() && imageExtensions.has(extname(entry.name).toLowerCase()))
            .map((entry) => entry.name)
            .sort()
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(names))
          return
        } catch (error) {
          next()
          return
        }
      }

      if (pathname.startsWith('/resource/hero/')) {
        const name = basename(pathname)
        if (!imageExtensions.has(extname(name).toLowerCase())) {
          next()
          return
        }

        try {
          const image = await readFile(resolve(heroDirectory, name))
          const types: Record<string, string> = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.webp': 'image/webp',
            '.gif': 'image/gif',
            '.avif': 'image/avif',
            '.svg': 'image/svg+xml'
          }
          res.setHeader('Content-Type', types[extname(name).toLowerCase()] || 'application/octet-stream')
          res.end(image)
          return
        } catch (error) {
          next()
        }
      } else {
        next()
      }
    })
  },
  async generateBundle(this: any) {
    const entries = await readdir(heroDirectory, { withFileTypes: true })
    const names = entries
      .filter((entry) => entry.isFile() && imageExtensions.has(extname(entry.name).toLowerCase()))
      .map((entry) => entry.name)
      .sort()

    for (const name of names) {
      const source = await readFile(resolve(heroDirectory, name))
      this.emitFile({
        type: 'asset',
        fileName: `resource/hero/${name}`,
        source
      })
    }

    this.emitFile({
      type: 'asset',
      fileName: 'resource/hero-manifest.json',
      source: JSON.stringify(names)
    })
  }
}

export default defineConfig({
  plugins: [vue(), heroImagePlugin, newsFilesPlugin()],
  server: {
    port: 5173,
  },
})
