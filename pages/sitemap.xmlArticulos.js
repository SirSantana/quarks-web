import fs from "fs";
import path from "path";
import matter from "gray-matter";
import {
  SITE_URL,
  idiomaDe,
  parDe,
  alternatesDe,
  fechaIso,
  PARES_POSTS,
  PARES_BLOG,
} from "@/src/lib/idiomaArticulos";

// Historias (/posts, carpeta postsmd) y guías (/blog, carpeta posts), con su versión en el otro idioma.
// next.config.js incluye esas carpetas en el servidor (outputFileTracingIncludes).

// Rutas escritas completas: así Vercel empaqueta solo estas dos carpetas y no todo el proyecto
const CARPETAS = {
  postsmd: path.join(process.cwd(), "postsmd"),
  posts: path.join(process.cwd(), "posts"),
};

function leerCarpeta(carpeta) {
  const dir = CARPETAS[carpeta];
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
      const iso = fechaIso(data.date || data.publishDate);
      const fecha = iso ? `\n    <lastmod>${iso}</lastmod>` : "";
      // Imagen principal del artículo, para Google Imágenes
      const imagen = data.image ? `\n    <image:image>\n      <image:loc>${escapar(data.image)}</image:loc>\n    </image:image>` : "";
      return `
  <url>
    <loc>${escapar(encodeURI(`${SITE_URL}${base}/${slug}`))}</loc>${fecha}${alternos}${imagen}
  </url>`;
    })
    .join("");
}

function generarSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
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
