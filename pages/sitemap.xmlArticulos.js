import fs from "fs";
import path from "path";
import matter from "gray-matter";
import {
  SITE_URL,
  idiomaDe,
  parDe,
  alternatesDe,
  PARES_POSTS,
  PARES_BLOG,
} from "@/src/lib/idiomaArticulos";

// Historias (/posts, carpeta postsmd) y guías (/blog, carpeta posts), con su versión en el otro idioma.
// next.config.js incluye esas carpetas en el servidor (outputFileTracingIncludes).

function leerCarpeta(carpeta) {
  const dir = path.join(process.cwd(), carpeta);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const { data } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      return { slug, data };
    });
}

function escapar(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function urlsDe(base, carpeta, pares) {
  const archivos = leerCarpeta(carpeta);
  const slugs = archivos.map((a) => a.slug);
  return archivos
    .map(({ slug, data }) => {
      const lang = idiomaDe(slug, data);
      const par = parDe(slug, lang, slugs, pares);
      const alternos = alternatesDe(base, slug, lang, par)
        .map(
          (a) =>
            `\n    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${escapar(encodeURI(a.href))}" />`
        )
        .join("");
      // Solo las guías traen la fecha en formato AAAA-MM-DD
      const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date || "")) ? `\n    <lastmod>${data.date}</lastmod>` : "";
      return `
  <url>
    <loc>${escapar(encodeURI(`${SITE_URL}${base}/${slug}`))}</loc>${fecha}${alternos}
  </url>`;
    })
    .join("");
}

function generarSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE_URL}/posts</loc>
  </url>
  <url>
    <loc>${SITE_URL}/blog</loc>
  </url>${urlsDe("/posts", "postsmd", PARES_POSTS)}${urlsDe("/blog", "posts", PARES_BLOG)}
</urlset>`;
}

function SiteMap() {}

export const getServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "text/xml");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate");
  res.write(generarSitemap());
  res.end();
  return { props: {} };
};

export default SiteMap;
