// Sitemap de diagnósticos: solo los terminados que se muestran a Google (ver debeIndexar)
import { supabaseAdmin } from "@/src/lib/diagnosticosServer";
import { debeIndexar } from "@/src/Components/Diagnostico/diagnosticoData";

const SITE_URL = "https://www.quarks.com.co";
const LOTE = 1000;

const escapar = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function diagnosticosIndexables() {
  const todos = [];
  for (let desde = 0; desde < 50000; desde += LOTE) {
    const { data, error } = await supabaseAdmin()
      .from("diagnostics")
      .select("slug, status, diagnostico, causas, precios, fecha")
      .eq("status", "done")
      .order("fecha", { ascending: false })
      .range(desde, desde + LOTE - 1);
    if (error) throw error;
    todos.push(...(data || []));
    if (!data || data.length < LOTE) break;
  }
  return todos.filter((d) => d.slug && debeIndexar({ ...d, causas: d.causas || [], precios: d.precios || [] }));
}

export async function getServerSideProps({ res }) {
  const hoy = new Date().toISOString();
  let urls = [
    `  <url><loc>${SITE_URL}/diagnostico</loc><lastmod>${hoy}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
    `  <url><loc>${SITE_URL}/diagnosticos</loc><lastmod>${hoy}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
  ];
  try {
    const diagnosticos = await diagnosticosIndexables();
    urls = urls.concat(
      diagnosticos.map(
        (d) =>
          `  <url><loc>${SITE_URL}/diagnostico/${escapar(d.slug)}</loc>${
            d.fecha ? `<lastmod>${new Date(d.fecha).toISOString()}</lastmod>` : ""
          }<changefreq>monthly</changefreq><priority>0.6</priority></url>`
      )
    );
  } catch (error) {
    console.error("Error generando el sitemap de diagnósticos:", error);
  }

  res.setHeader("Content-Type", "text/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate");
  res.write(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`);
  res.end();
  return { props: {} };
}

export default function Sitemap() {
  return null;
}
