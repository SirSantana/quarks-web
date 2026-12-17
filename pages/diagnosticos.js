import { useMemo, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { Search, Loader2, Sparkles, X } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import { TarjetaDiagnostico } from "@/src/Components/Diagnostico/InicioDiagnostico";
import { normalizar, SITE_URL } from "@/src/Components/HomeV2/utilsTaller";

const POR_PAGINA = 24;
const TITLE = "Fallas comunes de carros: causas y costos de reparación | Quarks";
const DESCRIPTION =
  "Diagnósticos de fallas reales de carros en Colombia: ruidos, vibraciones, luces del tablero y más, con causas probables, costos de reparación y talleres en Bogotá.";
const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";

export default function DiagnosticosPage({ iniciales, total }) {
  const [items, setItems] = useState(iniciales);
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const visibles = useMemo(() => {
    const q = normalizar(busqueda);
    if (!q) return items;
    return items.filter((d) => normalizar(`${d.mensaje_usuario} ${d.vehiculo} ${(d.servicios || []).join(" ")}`).includes(q));
  }, [items, busqueda]);

  const hayMas = items.length < total;

  async function cargarMas() {
    setCargando(true);
    setError("");
    try {
      const res = await fetch(`/api/diagnosticos/publicos?page=${pagina + 1}&porPagina=${POR_PAGINA}`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      const nuevos = (json.data || []).filter((n) => !items.some((i) => i.slug === n.slug));
      setItems((v) => [...v, ...nuevos]);
      setPagina((p) => p + 1);
    } catch {
      setError("No pudimos cargar más diagnósticos. Intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  const url = `${SITE_URL}/diagnosticos`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Fallas comunes de carros",
    numberOfItems: iniciales.length,
    itemListElement: iniciales.map((d, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/diagnostico/${d.slug}` })),
  };

  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={DESCRIPTION} />
        <meta name="robots" content={iniciales.length ? "index, follow" : "noindex, follow"} />
        <link rel="canonical" href={url} />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Quarks" />
        <meta property="og:locale" content="es_CO" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={TITLE} key="title" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </Head>
      <Encabezado enInicio={false} />
      <main>
        <section className="bg-gradient-to-b from-[#EEF4FF] to-white border-b border-[#E4EAF4]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-10 sm:pt-14">
            <h1 className="text-[30px] sm:text-[40px] leading-tight font-semibold tracking-tight text-[#0F1B33]">Fallas comunes de carros</h1>
            <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-[#3B475C]">
              {total > 0 ? `${total} problemas reales` : "Problemas reales"} que conductores describieron en Quarks, con sus causas probables, costos de reparación y
              talleres en Bogotá.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center">
              <div className="relative flex-1 max-w-xl">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#556070]" aria-hidden="true" />
                <label htmlFor="buscar-diagnostico" className="sr-only">
                  Buscar diagnósticos
                </label>
                <input
                  id="buscar-diagnostico"
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Busca por síntoma, marca o servicio"
                  className="w-full h-12 rounded-xl border border-[#DCE5F5] bg-white pl-10 pr-10 text-base text-[#0F1B33] placeholder:text-[#8A94A6] focus:outline-none focus:border-[#2F6BFF] focus:ring-4 focus:ring-[#2F6BFF]/15"
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda("")}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-[#556070] hover:bg-[#F5F8FF] ${foco}`}
                  >
                    <X size={16} aria-hidden="true" />
                    <span className="sr-only">Borrar búsqueda</span>
                  </button>
                )}
              </div>
              <Link
                href="/diagnostico"
                className={`h-12 px-5 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1F56D6] ${foco}`}
              >
                <Sparkles size={18} aria-hidden="true" /> Diagnosticar mi carro
              </Link>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12" aria-label="Diagnósticos">
          <p className="text-sm text-[#556070]" aria-live="polite">
            {busqueda
              ? `${visibles.length} ${visibles.length === 1 ? "resultado" : "resultados"} entre los ${items.length} cargados`
              : `Mostrando ${items.length} de ${total}`}
          </p>
          {visibles.length > 0 ? (
            <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibles.map((d) => (
                <li key={d.slug}>
                  <TarjetaDiagnostico item={d} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-[#DCE5F5] bg-[#F7FAFF] p-8 text-center">
              <p className="font-semibold text-[#0F1B33]">{busqueda ? "No encontramos ese problema" : "Aún no hay diagnósticos publicados"}</p>
              <p className="mt-1 text-[#556070]">Descríbelo y te damos las causas probables y los talleres que pueden ayudarte.</p>
              <Link href="/diagnostico" className={`mt-4 inline-flex h-11 px-5 rounded-xl bg-[#2F6BFF] text-white font-semibold items-center hover:bg-[#1F56D6] ${foco}`}>
                Hacer un diagnóstico
              </Link>
            </div>
          )}
          {error && (
            <p role="alert" className="mt-6 text-center text-sm text-[#B42318]">
              {error}
            </p>
          )}
          {hayMas && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={cargarMas}
                disabled={cargando}
                className={`h-11 px-6 rounded-xl border border-[#DCE5F5] bg-white font-semibold text-[#0F1B33] inline-flex items-center gap-2 hover:bg-[#F5F8FF] disabled:opacity-60 ${foco}`}
              >
                {cargando && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
                Cargar más diagnósticos
              </button>
            </div>
          )}
        </section>
      </main>
      <FooterV2 />
    </>
  );
}

export async function getStaticProps() {
  const { diagnosticosRecientes } = await import("@/src/lib/diagnosticosServer");
  try {
    const { items, total } = await diagnosticosRecientes({ limite: POR_PAGINA });
    return { props: { iniciales: items, total }, revalidate: 1800 };
  } catch (error) {
    console.error("Error cargando diagnósticos:", error);
    return { props: { iniciales: [], total: 0 }, revalidate: 60 };
  }
}
