import autopartes from '@/src/data/catalogo_autopartes.json';

function generateSiteMap() {
  const baseUrl = "https://www.quarks.com.co";

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
     ${autopartes
       .map((repuesto) => {
         return `
       <url>
         <loc>${baseUrl}/repuesto/${encodeURIComponent(repuesto.titulo)}</loc>
         <lastmod>${new Date().toISOString()}</lastmod>
         <changefreq>weekly</changefreq>
         <priority>0.8</priority>
       </url>
     `;
       })
       .join("")}
   </urlset>
 `;
}

export async function getServerSideProps({ res }) {
  const sitemap = generateSiteMap();

  res.setHeader("Content-Type", "text/xml");
  res.write(sitemap);
  res.end();

  return { props: {} };
}

export default function SiteMap() {}
