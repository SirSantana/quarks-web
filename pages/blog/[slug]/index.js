import matter from "gray-matter";
import path from "path";
import fs from "fs";
import MarkdownViewer from "@/src/Components/Blog/MarkdownVisualizer";
import { idiomaDe, parDe, alternatesDe, PARES_BLOG } from "@/src/lib/idiomaArticulos";

const POSTS_DIR = path.join(process.cwd(), "posts");

function slugsGuias() {
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

export function getStaticPaths() {
  return {
    paths: slugsGuias().map((slug) => ({ params: { slug } })),
    fallback: false,
  };
}

export function getStaticProps({ params }) {
  const fileContents = fs.readFileSync(path.join(POSTS_DIR, `${params.slug}.md`), "utf8");
  const { data, content } = matter(fileContents);

  const lang = idiomaDe(params.slug, data);
  const par = parDe(params.slug, lang, slugsGuias(), PARES_BLOG);

  return {
    props: {
      post: {
        slug: params.slug,
        meta: data,
        content,
      },
      lang,
      url: `/blog/${params.slug}`,
      alternates: alternatesDe("/blog", params.slug, lang, par),
    },
  };
}

export default function BlogPostPage({ post, lang, url, alternates }) {
  return (
    <MarkdownViewer
      content={post.content}
      meta={post.meta}
      url={url}
      lang={lang}
      alternates={alternates}
    />
  );
}
