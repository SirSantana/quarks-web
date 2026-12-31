import { SERVICIOS_PAGINA, urlServicio } from "@/src/Components/Servicios/serviciosData";
import { CIUDADES } from "@/src/lib/gasolineras";

const SITE_URL = "https://www.quarks.com.co";

// Home + una URL oficial por servicio (sin tildes, la misma que usan los enlaces del sitio)
const generateSiteMap = () => {
  const urls = SERVICIOS_PAGINA.map(
    (s) => `
  <url>
    <loc>${SITE_URL}${urlServicio(s.slug)}</loc>
  </url>`
  ).join("");
  // Precio de la gasolina por ciudad
  const gasolineras = CIUDADES.map((c) => `
  <url>
    <loc>${SITE_URL}${c.ruta}</loc>
  </url>`).join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
  </url>${urls}${gasolineras}
</urlset>`;
};

function SiteMap() {}

export const getServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "text/xml");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate");
  res.write(generateSiteMap());
  res.end();
  return { props: {} };
};

export default SiteMap;
