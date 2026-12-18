// Catálogo de repuestos: búsqueda, filtros por marca, modelo y categoría, y lista sin tarjetas con borde.
// Lo usan /repuestos, /repuestos/[categoria] y /repuestos/[categoria]/[marca].
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Search, X, ChevronRight, ChevronDown, MessageCircle, Plus, SlidersHorizontal } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import { urlServicio, SERVICIOS_PAGINA } from "@/src/Components/Servicios/serviciosData";
import { TileRepuesto, Condiciones, PREGUNTAS_REPUESTOS, foco } from "./RepuestoUI";
import { expandir, sinTildes, enlaceWhatsappBuscar } from "./repuestosUtils";

const POR_TANDA = 24;
const control =
  "h-11 rounded-xl bg-[#F2F6FD] px-3.5 text-[15px] text-[#0F1B33] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2F6BFF]/40 appearance-none";

function Selector({ id, etiqueta, value, onChange, children }) {
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {etiqueta}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${control} w-full pr-9 cursor-pointer`}>
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#556070]" aria-hidden="true" />
    </div>
  );
}

export default function CatalogoRepuestos({
  lista,
  categorias,
  categoria = null, // { slug, label, servicio } en páginas de categoría
  marcaFija = null, // "Chevrolet" en /repuestos/[categoria]/[marca]
  titulo,
  intro,
  total = null, // si viene, `lista` trae solo los primeros y el resto se pide a /api/repuestos/lista
  marcasDisponibles = null,
}) {
  const router = useRouter();
  const [datos, setDatos] = useState(lista);
  const [completo, setCompleto] = useState(!total || total <= lista.length);
  useEffect(() => {
    if (completo) return;
    let activo = true;
    fetch("/api/repuestos/lista")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((todos) => activo && (setDatos(todos), setCompleto(true)))
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, [completo]);
  const repuestos = useMemo(() => datos.map(expandir), [datos]);
  const etiquetas = useMemo(() => Object.fromEntries(categorias.map((c) => [c.slug, c.label])), [categorias]);

  const [busqueda, setBusqueda] = useState("");
  const [marca, setMarca] = useState(marcaFija || "");
  const [modelo, setModelo] = useState("");
  const [cat, setCat] = useState(categoria?.slug || "");
  const [orden, setOrden] = useState("relevancia");
  const [cantidad, setCantidad] = useState(POR_TANDA);
  const [verFiltros, setVerFiltros] = useState(false);

  // Filtros desde la URL (?q=&marca=&modelo=) para poder compartir una búsqueda
  useEffect(() => {
    if (!router.isReady) return;
    const { q, marca: m, modelo: mo } = router.query;
    if (typeof q === "string") setBusqueda(q);
    if (typeof m === "string" && !marcaFija) setMarca(m);
    if (typeof mo === "string") setModelo(mo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady]);

  useEffect(() => {
    if (!router.isReady) return;
    const t = setTimeout(() => {
      const query = { ...router.query };
      ["q", "marca", "modelo"].forEach((k) => delete query[k]);
      if (busqueda.trim()) query.q = busqueda.trim();
      if (marca && !marcaFija) query.marca = marca;
      if (modelo) query.modelo = modelo;
      router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda, marca, modelo]);

  useEffect(() => setCantidad(POR_TANDA), [busqueda, marca, modelo, cat, orden]);

  const marcas = useMemo(() => {
    if (marcasDisponibles) return marcasDisponibles;
    const cuenta = {};
    repuestos.forEach((r) => r.marca && (cuenta[r.marca] = (cuenta[r.marca] || 0) + 1));
    return Object.entries(cuenta).sort((a, b) => b[1] - a[1]).map(([m]) => m);
  }, [repuestos, marcasDisponibles]);

  const modelos = useMemo(() => {
    const set = new Set();
    repuestos.forEach((r) => (!marca || r.marca === marca) && (!cat || r.cat === cat) && r.modelos.forEach((m) => set.add(m)));
    return [...set].sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  }, [repuestos, marca, cat]);

  useEffect(() => {
    if (modelo && modelos.length && !modelos.includes(modelo)) setModelo("");
  }, [modelos, modelo]);

  const resultados = useMemo(() => {
    const palabras = sinTildes(busqueda).split(/\s+/).filter(Boolean);
    let r = repuestos.filter((x) => {
      if (marca && x.marca !== marca) return false;
      if (cat && x.cat !== cat) return false;
      if (modelo && !x.modelos.includes(modelo)) return false;
      if (!palabras.length) return true;
      const texto = sinTildes(`${x.nombre} ${etiquetas[x.cat]} ${x.marca || ""} ${x.modelos.join(" ")} ${x.codigo || ""} ${x.referencia || ""} ${x.fabricante || ""}`);
      return palabras.every((p) => texto.includes(p));
    });
    if (orden === "menor") r = [...r].sort((a, b) => (a.precio || Infinity) - (b.precio || Infinity));
    if (orden === "mayor") r = [...r].sort((a, b) => (b.precio || 0) - (a.precio || 0));
    if (orden === "nombre") r = [...r].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return r;
  }, [repuestos, busqueda, marca, modelo, cat, orden, etiquetas]);

  const hayFiltros = Boolean(busqueda || (marca && !marcaFija) || modelo || (cat && !categoria));
  const limpiar = () => {
    setBusqueda("");
    if (!marcaFija) setMarca("");
    setModelo("");
    if (!categoria) setCat("");
  };

  const servicioInstalacion = categoria ? SERVICIOS_PAGINA.find((s) => s.slug === categoria.servicio) : null;
  const totalCat = (slug) => categorias.find((c) => c.slug === slug)?.total || 0;

  // Lista de categorías: en el catálogo general filtra; en una categoría, lleva a la otra página
  const listaCategorias = (horizontal = false) => {
    const items = [{ slug: "", label: "Todas", total: total || repuestos.length }, ...categorias];
    return (
      <ul className={horizontal ? "flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 [scrollbar-width:none]" : "space-y-0.5"}>
        {items.map((c) => {
          const activa = (cat || "") === c.slug;
          const clase = horizontal
            ? `shrink-0 inline-flex items-center h-9 px-3.5 rounded-full text-sm whitespace-nowrap ${foco} ${
                activa ? "bg-[#2F6BFF] text-white" : "bg-[#F2F6FD] text-[#3B475C] hover:bg-[#E8EFFD]"
              }`
            : `w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[14px] ${foco} ${
                activa ? "bg-[#EEF4FF] text-[#1F56D6] font-medium" : "text-[#3B475C] hover:bg-[#F5F8FF] hover:text-[#0F1B33]"
              }`;
          const contenido = (
            <>
              <span className="truncate">{c.label}</span>
              {!horizontal && <span className={`text-xs tabular-nums ${activa ? "text-[#2F6BFF]" : "text-[#8A94A6]"}`}>{c.total}</span>}
            </>
          );
          return (
            <li key={c.slug || "todas"}>
              {categoria ? (
                <Link href={c.slug ? `/repuestos/${c.slug}` : "/repuestos"} aria-current={activa ? "page" : undefined} className={clase}>
                  {contenido}
                </Link>
              ) : (
                <button type="button" onClick={() => setCat(c.slug)} aria-pressed={activa} className={clase}>
                  {contenido}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <Encabezado enInicio={false} />
      <main className="bg-white">
        {/* ── Encabezado y búsqueda ─────────────────────────────────── */}
        <section className="bg-gradient-to-b from-[#EEF4FF] to-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pb-10">
            <nav aria-label="Ruta" className="text-sm text-[#556070]">
              <ol className="flex flex-wrap items-center gap-1">
                <li>
                  <Link href="/" className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                    Inicio
                  </Link>
                </li>
                <ChevronRight size={14} aria-hidden="true" />
                <li>
                  {categoria ? (
                    <Link href="/repuestos" className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                      Repuestos
                    </Link>
                  ) : (
                    <span aria-current="page">Repuestos</span>
                  )}
                </li>
                {categoria && (
                  <>
                    <ChevronRight size={14} aria-hidden="true" />
                    <li>
                      {marcaFija ? (
                        <Link href={`/repuestos/${categoria.slug}`} className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                          {categoria.label}
                        </Link>
                      ) : (
                        <span aria-current="page">{categoria.label}</span>
                      )}
                    </li>
                  </>
                )}
                {marcaFija && (
                  <>
                    <ChevronRight size={14} aria-hidden="true" />
                    <li aria-current="page">{marcaFija}</li>
                  </>
                )}
              </ol>
            </nav>

            <h1 className="mt-6 text-[30px] sm:text-[42px] leading-[1.1] font-semibold tracking-tight text-[#0F1B33] text-balance">{titulo}</h1>
            <p className="mt-3 max-w-2xl text-[16px] sm:text-[17px] leading-relaxed text-[#3B475C]">{intro}</p>

            <div className="mt-6 max-w-3xl relative">
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#556070]" aria-hidden="true" />
              <label htmlFor="buscar-repuesto" className="sr-only">
                Buscar repuesto
              </label>
              <input
                id="buscar-repuesto"
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Busca por repuesto, modelo, código o referencia"
                autoComplete="off"
                className="w-full h-14 rounded-2xl bg-white pl-12 pr-12 text-base text-[#0F1B33] placeholder:text-[#8A94A6] shadow-[0_10px_30px_-12px_rgba(47,107,255,0.35)] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/50"
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda("")}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-[#556070] hover:bg-[#F2F6FD] ${foco}`}
                >
                  <X size={18} aria-hidden="true" />
                  <span className="sr-only">Borrar búsqueda</span>
                </button>
              )}
            </div>

            <div className="mt-6">
              <Condiciones />
            </div>
          </div>
        </section>

        {/* ── Filtros y resultados ──────────────────────────────────── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16" aria-label="Repuestos">
          <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-10">
            <aside className="hidden lg:block pt-2">
              <h2 className="px-3 text-sm font-semibold text-[#0F1B33]">Categorías</h2>
              <div className="mt-2 lg:sticky lg:top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">
                {listaCategorias(false)}
              </div>
            </aside>

            <div className="min-w-0">
              {/* Barra de filtros */}
              <div className="sticky top-16 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 bg-white/95 backdrop-blur">
                <div className="flex flex-wrap items-center gap-2">
                  {!marcaFija && marcas.length > 1 && (
                    <div role="group" aria-label="Marca de tu carro" className="flex items-center gap-1 rounded-xl bg-[#F2F6FD] p-1 overflow-x-auto [scrollbar-width:none]">
                      {["", ...marcas.slice(0, 5)].map((m) => (
                        <button
                          key={m || "todas"}
                          type="button"
                          onClick={() => setMarca(m)}
                          aria-pressed={marca === m}
                          className={`h-9 px-3.5 rounded-lg text-sm whitespace-nowrap transition-colors ${foco} ${
                            marca === m ? "bg-white text-[#1F56D6] font-semibold shadow-sm" : "text-[#3B475C] hover:text-[#0F1B33]"
                          }`}
                        >
                          {m || "Todas las marcas"}
                        </button>
                      ))}
                      {marcas.length > 5 && (
                        <div className="relative shrink-0">
                          <label htmlFor="otras-marcas" className="sr-only">
                            Otras marcas
                          </label>
                          <select
                            id="otras-marcas"
                            value={marcas.slice(5).includes(marca) ? marca : ""}
                            onChange={(e) => setMarca(e.target.value)}
                            className={`h-9 pl-3.5 pr-8 rounded-lg text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/40 ${
                              marcas.slice(5).includes(marca) ? "bg-white text-[#1F56D6] font-semibold shadow-sm" : "bg-transparent text-[#3B475C]"
                            }`}
                          >
                            <option value="">Otras marcas</option>
                            {[...marcas.slice(5)].sort((a, b) => a.localeCompare(b, "es")).map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#556070]" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setVerFiltros((v) => !v)}
                    aria-expanded={verFiltros}
                    className={`sm:hidden h-11 px-3.5 rounded-xl bg-[#F2F6FD] text-sm text-[#0F1B33] inline-flex items-center gap-2 ${foco}`}
                  >
                    <SlidersHorizontal size={16} aria-hidden="true" /> Modelo y orden
                  </button>
                  <div className={`${verFiltros ? "grid" : "hidden"} sm:flex grid-cols-2 gap-2 w-full sm:w-auto sm:ml-auto`}>
                    <div className="sm:w-52">
                      <Selector id="filtro-modelo" etiqueta="Modelo de tu carro" value={modelo} onChange={setModelo}>
                        <option value="">Todos los modelos</option>
                        {modelos.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </Selector>
                    </div>
                    <div className="sm:w-48">
                      <Selector id="filtro-orden" etiqueta="Ordenar" value={orden} onChange={setOrden}>
                        <option value="relevancia">Recomendados</option>
                        <option value="menor">Menor precio</option>
                        <option value="mayor">Mayor precio</option>
                        <option value="nombre">Nombre (A-Z)</option>
                      </Selector>
                    </div>
                  </div>
                </div>
                <div className="lg:hidden mt-3">
                  {listaCategorias(true)}
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-[#556070]" aria-live="polite">
                  {!completo && !hayFiltros && total ? total : resultados.length} {resultados.length === 1 && completo ? "repuesto" : "repuestos"}
                  {modelo ? ` para ${modelo}` : ""}
                  {!completo && hayFiltros ? " (cargando el catálogo completo…)" : ""}
                </p>
                {hayFiltros && (
                  <button type="button" onClick={limpiar} className={`text-sm font-medium text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}>
                    Quitar filtros
                  </button>
                )}
              </div>

              {resultados.length > 0 ? (
                <>
                  <ul className="mt-5 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-9">
                    {resultados.slice(0, cantidad).map((r, i) => (
                      <li key={r.slug}>
                        <TileRepuesto r={r} catLabel={etiquetas[r.cat]} prioridad={i < 4} />
                      </li>
                    ))}
                  </ul>
                  {(cantidad < resultados.length || (!completo && !hayFiltros)) && (
                    <div className="mt-12 flex flex-col items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCantidad((c) => c + POR_TANDA)}
                        disabled={!completo && cantidad >= resultados.length}
                        className={`h-12 px-7 rounded-xl bg-[#EEF4FF] text-[#1F56D6] font-semibold hover:bg-[#DCE8FF] ${foco}`}
                      >
                        Ver más repuestos
                      </button>
                      <span className="text-sm text-[#556070]">
                        Viendo {Math.min(cantidad, resultados.length)} de {completo || hayFiltros ? resultados.length : total}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="mt-8 rounded-2xl bg-[#F5F8FF] px-6 py-12 text-center">
                  <p className="text-lg font-semibold text-[#0F1B33]">No encontramos ese repuesto en el catálogo</p>
                  <p className="mt-1.5 text-[#556070] max-w-md mx-auto">
                    Puede que lo tengamos aunque no esté publicado. Escríbenos con la referencia o el modelo de tu carro y lo buscamos.
                  </p>
                  <a
                    href={enlaceWhatsappBuscar(busqueda)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-5 inline-flex h-12 px-6 rounded-xl bg-[#2F6BFF] text-white font-semibold items-center gap-2 hover:bg-[#1F56D6] ${foco}`}
                  >
                    <MessageCircle size={18} aria-hidden="true" /> Preguntar por WhatsApp
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── Cómo comprar ──────────────────────────────────────────── */}
        <section aria-labelledby="t-comprar" className="bg-[#F5F8FF]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
            <h2 id="t-comprar" className="text-2xl sm:text-[28px] font-semibold text-[#0F1B33]">
              Cómo comprar
            </h2>
            <ol className="mt-8 grid md:grid-cols-3 gap-8 md:gap-10">
              {[
                ["Elige el repuesto", "Búscalo por nombre, modelo o referencia y toca «Comprar por WhatsApp»."],
                ["Confirmamos que le sirva", "Revisamos la referencia con los datos de tu carro y te damos el total con el envío."],
                ["Paga y recíbelo", "Paga con el medio que prefieras. Te llega en 48 horas a cualquier ciudad de Colombia."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="w-9 h-9 shrink-0 rounded-full bg-[#2F6BFF] text-white font-semibold grid place-items-center">{i + 1}</span>
                  <div>
                    <h3 className="text-lg font-semibold text-[#0F1B33]">{t}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-[#556070]">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Instalación y preguntas ───────────────────────────────── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-12">
          <div>
            <h2 className="text-2xl sm:text-[28px] font-semibold text-[#0F1B33]">¿Necesitas quién lo instale?</h2>
            <p className="mt-2 text-[#556070] max-w-md">Encuentra talleres en Bogotá con horario, ubicación y WhatsApp.</p>
            <ul className="mt-5 space-y-1">
              {(servicioInstalacion ? [servicioInstalacion] : [])
                .concat(SERVICIOS_PAGINA.filter((s) => ["suspension", "frenos", "motor", "clutch"].includes(s.slug) && s.slug !== servicioInstalacion?.slug))
                .slice(0, 4)
                .map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={urlServicio(s.slug)}
                      className={`group flex items-center gap-3 rounded-xl px-2 py-2.5 -mx-2 hover:bg-[#F5F8FF] ${foco}`}
                    >
                      <img src={s.icono} alt="" width="36" height="36" className="w-9 h-9 rounded-lg bg-[#EEF4FF] object-contain p-1" />
                      <span className="flex-1 text-[15px] font-medium text-[#0F1B33] group-hover:text-[#1F56D6]">Talleres de {s.label.toLowerCase()}</span>
                      <ChevronRight size={18} className="text-[#2F6BFF]" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
          <div>
            <h2 className="text-2xl sm:text-[28px] font-semibold text-[#0F1B33]">Preguntas frecuentes</h2>
            <div className="mt-4 divide-y divide-[#E4EAF4]">
              {PREGUNTAS_REPUESTOS.map((f) => (
                <details key={f.p} className="group">
                  <summary
                    className={`flex items-center justify-between gap-4 py-4 cursor-pointer list-none text-[16px] font-medium text-[#0F1B33] rounded ${foco} [&::-webkit-details-marker]:hidden`}
                  >
                    {f.p}
                    <Plus size={18} className="shrink-0 text-[#2F6BFF] transition-transform group-open:rotate-45" aria-hidden="true" />
                  </summary>
                  <p className="pb-4 -mt-1 text-[15px] leading-relaxed text-[#3B475C]">{f.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

