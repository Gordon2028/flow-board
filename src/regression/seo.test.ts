import { afterEach, describe, expect, it, vi } from 'vitest'
import html from '../../index.html?raw'
import llms from '../../public/llms.txt?raw'
import config from '../../vite.config'

const doc = new DOMParser().parseFromString(html, 'text/html')
const meta = (sel: string) => doc.querySelector(sel)?.getAttribute('content') ?? ''

describe('page head (search engines and link previews)', () => {
  it('has a descriptive, keyword-first title that fits in search results', () => {
    const title = doc.title
    expect(title).toMatch(/FlowBoard/)
    expect(title).toMatch(/Kanban/i)
    expect(title.length).toBeGreaterThanOrEqual(30)
    expect(title.length).toBeLessThanOrEqual(60)
  })

  it('has a meta description of a useful length', () => {
    const d = meta('meta[name="description"]')
    expect(d.length).toBeGreaterThanOrEqual(110)
    expect(d.length).toBeLessThanOrEqual(165)
  })

  it('declares language, viewport, charset, theme colour and robots', () => {
    expect(doc.documentElement.lang).toBe('en')
    expect(meta('meta[name="viewport"]')).toContain('width=device-width')
    expect(doc.querySelector('meta[charset]')).not.toBeNull()
    expect(meta('meta[name="theme-color"]')).toMatch(/^#[0-9a-f]{6}$/i)
    expect(meta('meta[name="robots"]')).toContain('index')
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull()
  })

  it('has Open Graph and Twitter tags', () => {
    expect(meta('meta[property="og:type"]')).toBe('website')
    expect(meta('meta[property="og:site_name"]')).toBe('FlowBoard')
    expect(meta('meta[property="og:title"]')).not.toBe('')
    expect(meta('meta[property="og:description"]')).not.toBe('')
    expect(meta('meta[name="twitter:card"]')).toBe('summary_large_image')
    expect(meta('meta[name="twitter:title"]')).not.toBe('')
    expect(meta('meta[name="twitter:description"]')).not.toBe('')
  })

  it('has valid structured data describing the app', () => {
    const script = doc.querySelector('script[type="application/ld+json"]')
    const data = JSON.parse(script?.textContent ?? '{}') as Record<string, unknown>
    expect(data['@context']).toBe('https://schema.org')
    expect(data['@type']).toBe('WebApplication')
    expect(data.name).toBe('FlowBoard')
    expect(Array.isArray(data.featureList)).toBe(true)
  })

  it('has a placeholder where the site URL tags are added at build time', () => {
    expect(html).toContain('<!--seo-urls-->')
  })
})

describe('content for visitors that do not run JavaScript', () => {
  it('ships a heading, summary and feature list inside #root, and a noscript note', () => {
    const root = doc.getElementById('root')
    expect(root?.querySelector('main h1')?.textContent).toBe('FlowBoard')
    expect(root?.querySelector('p')?.textContent).toMatch(/Kanban/)
    expect(root?.querySelectorAll('li').length).toBeGreaterThanOrEqual(3)
    expect(root?.querySelector('noscript')).not.toBeNull()
  })

  it('has an llms.txt that explains the app to AI assistants', () => {
    expect(llms).toMatch(/^# FlowBoard/)
    expect(llms).toMatch(/Kanban/)
    expect(llms).toMatch(/account/i)
  })
})

describe('page speed', () => {
  it('loads the web font without blocking first paint', () => {
    const blocking = [...doc.querySelectorAll('link[rel="stylesheet"]')].filter((l) => l.closest('noscript') === null)
    expect(blocking.map((l) => l.getAttribute('href'))).not.toContainEqual(expect.stringContaining('fonts.googleapis.com'))
    const preload = doc.querySelector('link[rel="preload"][as="style"]')
    expect(preload?.getAttribute('href')).toContain('display=swap')
    expect(html).toMatch(/<noscript>[\s\S]*fonts\.googleapis\.com[\s\S]*<\/noscript>/)
  })

  it('opens connections to the font hosts early', () => {
    const hosts = [...doc.querySelectorAll('link[rel="preconnect"]')].map((l) => l.getAttribute('href'))
    expect(hosts).toContain('https://fonts.googleapis.com')
    expect(hosts).toContain('https://fonts.gstatic.com')
  })
})

// ---- the build plugin that adds site-URL-dependent tags and files ----

interface SeoPlugin {
  name: string
  transformIndexHtml: (html: string, ctx: { path: string }) => string
  generateBundle: (this: { emitFile: (f: { type: string; fileName: string; source: string }) => void }) => void
}
type ConfigFn = (env: { mode: string; command: 'build' }) => { plugins: unknown[] }

const seoPlugin = (): SeoPlugin => {
  const cfg = (config as unknown as ConfigFn)({ mode: 'production', command: 'build' })
  const plugin = cfg.plugins.find((p) => (p as { name?: string })?.name === 'flowboard-seo')
  if (!plugin) throw new Error('seo plugin not found in vite.config.ts')
  return plugin as SeoPlugin
}
const emitted = (plugin: SeoPlugin) => {
  const files: Record<string, string> = {}
  plugin.generateBundle.call({ emitFile: (f) => void (files[f.fileName] = f.source) })
  return files
}
const stub = (env: Record<string, string>) => {
  for (const key of ['VITE_SITE_URL', 'VERCEL_ENV', 'VERCEL_PROJECT_PRODUCTION_URL']) vi.stubEnv(key, env[key] ?? '')
}

describe('SEO build plugin', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('adds canonical, og:url and a social image when the site URL is set', () => {
    stub({ VITE_SITE_URL: 'https://flowboard.test/' }) // trailing slash is tolerated
    const out = seoPlugin().transformIndexHtml(html, { path: '/index.html' })
    expect(out).not.toContain('<!--seo-urls-->')
    expect(out).toContain('<link rel="canonical" href="https://flowboard.test/" />')
    expect(out).toContain('<meta property="og:url" content="https://flowboard.test/" />')
    expect(out).toContain('<meta property="og:image" content="https://flowboard.test/og-image.png" />')
    expect(out).toMatch(/og:image:alt/)
    expect(out).toContain('twitter:image')
  })

  it('adds nothing absolute when there is no site URL', () => {
    stub({})
    const out = seoPlugin().transformIndexHtml(html, { path: '/index.html' })
    expect(out).not.toContain('<!--seo-urls-->')
    expect(out).not.toContain('rel="canonical"')
    expect(out).not.toContain('og:image"')
  })

  it('uses the Vercel production domain automatically on production builds', () => {
    stub({ VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'flow-board.vercel.app' })
    expect(seoPlugin().transformIndexHtml(html, { path: '/index.html' })).toContain('href="https://flow-board.vercel.app/"')
  })

  it('does not point preview deployments at the production URL', () => {
    stub({ VERCEL_ENV: 'preview', VERCEL_PROJECT_PRODUCTION_URL: 'flow-board.vercel.app' })
    expect(seoPlugin().transformIndexHtml(html, { path: '/index.html' })).not.toContain('rel="canonical"')
  })

  it('lets VITE_SITE_URL (a custom domain) win over the Vercel domain', () => {
    stub({ VITE_SITE_URL: 'https://flowboard.app', VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'flow-board.vercel.app' })
    expect(seoPlugin().transformIndexHtml(html, { path: '/index.html' })).toContain('href="https://flowboard.app/"')
  })

  it('emits robots.txt and sitemap.xml that point at the site', () => {
    stub({ VITE_SITE_URL: 'https://flowboard.test' })
    const files = emitted(seoPlugin())
    expect(files['robots.txt']).toContain('User-agent: *')
    expect(files['robots.txt']).toContain('Allow: /')
    expect(files['robots.txt']).toContain('Sitemap: https://flowboard.test/sitemap.xml')
    expect(files['sitemap.xml']).toContain('<loc>https://flowboard.test/</loc>')
    expect(files['sitemap.xml']).toContain('http://www.sitemaps.org/schemas/sitemap/0.9')
  })

  it('still emits robots.txt (without a sitemap line) when the site URL is unknown', () => {
    stub({})
    const files = emitted(seoPlugin())
    expect(files['robots.txt']).toContain('Allow: /')
    expect(files['robots.txt']).not.toContain('Sitemap:')
    expect(files['sitemap.xml']).toBeUndefined()
  })
})
