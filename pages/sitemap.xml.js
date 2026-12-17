import { categorias } from "@/src/data/Categorias";

const SITE_URL = "https://www.quarks.com.co";

const generateSiteMap = (data) => {
  // Convierte "Aire acondicionado" -> "aire-acondicionado" y elimina repetidos
  const slugs = [
    ...new Set(
      data
        .filter((item) => item?.url)
        .map((item) => item.url.toLowerCase().trim().replace(/\s+/g, "-"))
    ),
  ];

  const urls = slugs
    .map(
      (slug) => `
  <url>
    <loc>${SITE_URL}/explore/talleres/carro/${slug}/bogota</loc>
  </url>`
    )
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
  </url>${urls}
</urlset>`;
};

function SiteMap() {}

export const getServerSideProps = async ({ res }) => {
  const sitemap = generateSiteMap(categorias);
  res.setHeader("Content-Type", "text/xml");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate");
  res.write(sitemap);
  res.end();

  return {
    props: {},
  };
};

export default SiteMap;
