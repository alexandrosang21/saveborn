import type { APIRoute } from 'astro'
import { GUIDES } from '../web/guides.js'

export const GET: APIRoute = ({ site }) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/skyrim-quests', '/nordic-souls', '/guides', ...GUIDES.map((g) => g.path)].map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`).join('\n')}
</urlset>
`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  )
