import { todosLosTalleres } from '@/src/lib/talleresTodos'
const generateSiteMap = (data) => {

  const posts= [];

  for (const i in data) {
    posts.push(data[i]);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://www.quarks.com.co/</loc>
  </url>
  ${posts.filter(item => item?.userName).map(item => `<url>
    <loc>https://www.quarks.com.co/${encodeURIComponent(item.userName)}</loc>
  </url>`).join('')}
</urlset>`;
};

function SiteMap() { }

export const getServerSideProps = async ({ res }) => {
  // Lista de la API (con talleres.json como respaldo si la API falla)
  const sitemap = generateSiteMap(await todosLosTalleres());
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  res.setHeader('Content-Type', 'text/xml');
  res.write(sitemap);
  res.end();

  return {
    props: {},
  };
};

export default SiteMap;