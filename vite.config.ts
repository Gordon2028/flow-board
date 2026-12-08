import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const OG_IMAGE_ALT = 'A FlowBoard Kanban board with Backlog, In Progress, In Review and Done columns of task cards.'

/**
 * SEO files that depend on the public site URL: canonical + og:url tags, robots.txt and sitemap.xml.
 * The URL comes from VITE_SITE_URL (e.g. https://flowboard.example.com). On Vercel production builds it falls
 * back to the project's production domain. Without a URL, robots.txt is still emitted (no sitemap line).
 */
function seo(siteUrl: string | undefined): Plugin {
  const base = siteUrl?.replace(/\/+$/, '')
  return {
    name: 'flowboard-seo',
    transformIndexHtml(html, ctx) {
      // '/index.html' -> '/' (also handles pages in subfolders, e.g. '/about/index.html' -> '/about/')
      const page = ctx.path.replace(/index\.html$/, '')
      const urls = base
        ? [
            `<link rel="canonical" href="${base}${page}" />`,
            `<meta property="og:url" content="${base}${page}" />`,
            `<meta property="og:image" content="${base}/og-image.png" />`,
            `<meta property="og:image:width" content="1200" />`,
            `<meta property="og:image:height" content="630" />`,
            `<meta property="og:image:alt" content="${OG_IMAGE_ALT}" />`,
            `<meta name="twitter:image" content="${base}/og-image.png" />`,
            `<meta name="twitter:image:alt" content="${OG_IMAGE_ALT}" />`,
          ].join('\n    ')
        : ''
      return html.replace('<!--seo-urls-->', urls)
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /', ...(base ? ['', `Sitemap: ${base}/sitemap.xml`] : [])]
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robots.join('\n')}\n` })
      if (base) {
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
  </url>
</urlset>
`
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '') // '' prefix also exposes Vercel's build-time variables to this config only
  const vercelProduction =
    env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined
  return {
    plugins: [react(), seo(env.VITE_SITE_URL || vercelProduction)],
  }
})
