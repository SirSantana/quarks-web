import fs from "fs";
import path from "path";
import matter from "gray-matter";
import Link from "next/link";
import Layout from "@/src/Components/Layout";
import { idiomaDe } from "@/src/lib/idiomaArticulos";

// Antes esta página era un borrador en inglés con dos enlaces sueltos.
// Ahora lista todas las guías de la carpeta posts, en español e inglés.
export async function getStaticProps() {
  const dir = path.join(process.cwd(), "posts");
  const guias = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const { data } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      return {
        slug,
        lang: idiomaDe(slug, data),
        titulo: data.title || slug,
        resumen: data.description || "",
        imagen: data.image || null,
        fecha: data.date ? String(data.date) : "",
      };
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  return { props: { guias } };
}

function TarjetaGuia({ guia }) {
  return (
    <li>
      <Link
        href={`/blog/${guia.slug}`}
        className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
      >
        <span className="block aspect-[16/10] rounded-2xl overflow-hidden bg-[#EEF4FF]">
          {guia.imagen && (
            <img
              src={guia.imagen}
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 motion-reduce:transition-none"
            />
          )}
        </span>
        <h3 className="mt-4 font-semibold text-[#0F1B33] leading-snug group-hover:text-[#2F6BFF]">
          {guia.titulo}
        </h3>
        {guia.resumen && <p className="mt-1.5 text-sm text-[#556070] line-clamp-3">{guia.resumen}</p>}
      </Link>
    </li>
  );
}

export default function BlogPage({ guias }) {
  const espanol = guias.filter((g) => g.lang !== "en");
  const ingles = guias.filter((g) => g.lang === "en");

  return (
    <Layout
      title="Guías para entender tu carro: fallas, síntomas y costos | Quarks"
      description="Guías claras sobre fallas comunes del carro: síntomas, causas y cuánto cuesta repararlas. Llega al taller sabiendo qué preguntar."
      url="/blog"
    >
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0F1B33] tracking-tight">
            Guías para entender tu carro
          </h1>
          <p className="mt-3 text-[#556070] max-w-2xl">
            Aprende a reconocer fallas comunes y llega al taller sabiendo qué preguntar.
          </p>

          <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {espanol.map((g) => (
              <TarjetaGuia key={g.slug} guia={g} />
            ))}
          </ul>

          {ingles.length > 0 && (
            <section lang="en" className="mt-20" aria-labelledby="t-guides-en">
              <h2 id="t-guides-en" className="text-2xl font-bold text-[#0F1B33] tracking-tight">
                Guides in English
              </h2>
              <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {ingles.map((g) => (
                  <TarjetaGuia key={g.slug} guia={g} />
                ))}
              </ul>
            </section>
          )}

          <p className="mt-16 text-sm text-[#556070]">
            ¿Te gustan las historias de ingeniería?{" "}
            <Link href="/posts" className="font-semibold text-[#2F6BFF] hover:underline">
              Lee las historias de carros y camiones
            </Link>
            .
          </p>
        </div>
      </div>
    </Layout>
  );
}
