import fs from "fs";
import path from "path";
import matter from "gray-matter";
import ArticlePage from "@/src/Components/ArticlePage";
import { idiomaDe, parDe, alternatesDe, articuloJsonLd, PARES_POSTS } from "@/src/lib/idiomaArticulos";

// Carpeta donde viven los .md
const ARTICLES_DIR = path.join(process.cwd(), "postsmd");

export async function getStaticPaths() {
  const files = fs.readdirSync(ARTICLES_DIR).filter((f) => f.endsWith(".md"));
  return {
    paths: files.map((f) => ({
      params: { slug: f.replace(".md", "") },
    })),
    fallback: false,
  };
}

export async function getStaticProps({ params }) {
  const filePath = path.join(ARTICLES_DIR, `${params.slug}.md`);
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data: frontmatter, content } = matter(raw);

  const slugs = fs
    .readdirSync(ARTICLES_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(".md", ""));

  const lang = idiomaDe(params.slug, frontmatter);
  const par = parDe(params.slug, lang, slugs, PARES_POSTS);

  // ── Artículos relacionados ──────────────────────────────────────────────────
  const allArticles = slugs
    .filter((s) => s !== params.slug && s !== par)
    .map((slug) => {
      const { data } = matter(fs.readFileSync(path.join(ARTICLES_DIR, `${slug}.md`), "utf-8"));
      return {
        slug,
        lang: idiomaDe(slug, data),
        title: data.title || "",
        subtitle: data.subtitle || "",
        badge: data.badge || null,
        readTime: data.readTime || null,
        publishDate: data.publishDate || null,
        image: data.image || null,
        imageAlt: data.imageAlt || null,
      };
    });

  // Prioridad: mismo idioma, luego mismo badge. Toma 3 máximo.
  const currentBadge = (frontmatter.badge || "").toLowerCase();
  const relatedArticles = allArticles
    .filter((a) => a.lang === lang)
    .map((a) => ({ ...a, score: (a.badge || "").toLowerCase() === currentBadge ? 2 : 1 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ score, lang: _l, ...rest }) => rest);

  return {
    props: {
      frontmatter,
      content,
      relatedArticles,
      lang,
      url: `/posts/${params.slug}`,
      alternates: alternatesDe("/posts", params.slug, lang, par),
      jsonLd: articuloJsonLd({
        url: `/posts/${params.slug}`,
        titulo: frontmatter.title || params.slug,
        descripcion: frontmatter.subtitle || "",
        imagen: frontmatter.image || null,
        fecha: frontmatter.publishDate,
        lang,
        categoria: frontmatter.badge || null,
        seccion: { nombre: lang === "en" ? "Stories" : "Historias", url: lang === "en" ? "/posts#english" : "/posts" },
      }),
    },
  };
}

export default function ArticuloPage({ frontmatter, content, relatedArticles, lang, url, alternates, jsonLd }) {
  return (
    <ArticlePage
      frontmatter={frontmatter}
      content={content}
      relatedArticles={relatedArticles}
      lang={lang}
      url={url}
      alternates={alternates}
      jsonLd={jsonLd}
    />
  );
}
