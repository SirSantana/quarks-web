// Sitemap de repuestos: catálogo, categorías, categoría + marca y cada repuesto
import { todosLosRepuestos, categoriasRepuestos } from "@/src/Components/Repuestos/catalogo";
import { slugify } from "@/src/Components/Repuestos/repuestosUtils";

const SITE_URL = "https://www.quarks.com.co";
const escapar = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function getServerSideProps({ res }) {
  const repuestos = todosLosRepuestos();
  const marcasPorCategoria = new Set(repuestos.filter((p) => p.marca).map((p) => `${p.categoria.slug}/${slugify(p.marca)}`));
  const rutas = [
    ["/repuestos", "0.8"],
    ...categoriasRepuestos().map((c) => [`/repuestos/${c.slug}`, "0.7"]),
    ...[...marcasPorCategoria].map((r) => [`/repuestos/${r}`, "0.6"]),
    ...repuestos.map((p) => [`/repuesto/${encodeURIComponent(p.slug)}`, "0.6"]),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map(([r, prioridad]) => `  <url><loc>${SITE_URL}${escapar(r)}</loc><changefreq>weekly</changefreq><priority>${prioridad}</priority></url>`).join("\n")}
</urlset>`;
  res.setHeader("Content-Type", "text/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate");
  res.write(xml);
  res.end();
  return { props: {} };
}

export default function SiteMap() {
  return null;
}
