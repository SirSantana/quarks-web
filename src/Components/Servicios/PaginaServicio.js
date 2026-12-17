// Página de un servicio: /explore/talleres/carro/{servicio}/bogota
// Mismo estilo y misma lógica de lista + mapa que el home.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { LocateFixed, Loader2, Map as IconoMapa, List, SlidersHorizontal, ChevronRight, ChevronDown, CheckCircle2 } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import TallerCard from "@/src/Components/HomeV2/TallerCard";
import { ahoraEnBogota, estadoHorario, distanciaKm, nombreLocalidad } from "@/src/Components/HomeV2/utilsTaller";
import { SERVICIOS_PAGINA, urlServicio } from "./serviciosData";

const MapaTalleres = dynamic(() => import("@/src/Components/HomeV2/MapaTalleres"), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-[#EEF4FF] animate-pulse" />,
});

const POR_PAGINA = 12;
const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";

export default function PaginaServicio({ servicio, talleres, ciudad, faqs, intro }) {
  const resultadosRef = useRef(null);
  const [localidad, setLocalidad] = useState("");
  const [soloAbiertos, setSoloAbiertos] = useState(false);
  const [orden, setOrden] = useState("recomendados");
  const [usuario, setUsuario] = useState(null);
  const [ubicando, setUbicando] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState("");
  const [ahora, setAhora] = useState(null);
  const [cantidad, setCantidad] = useState(POR_PAGINA);
  const [mapaAbierto, setMapaAbierto] = useState(false);
  const [destacadoId, setDestacadoId] = useState(null);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [enLista, setEnLista] = useState(false);

  useEffect(() => {
    setAhora(ahoraEnBogota());
    const id = setInterval(() => setAhora(ahoraEnBogota()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = resultadosRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setEnLista(e.isIntersecting), { rootMargin: "-40% 0px -40% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = mapaAbierto ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mapaAbierto]);

  useEffect(() => setCantidad(POR_PAGINA), [localidad, soloAbiertos, orden]);

  const localidades = useMemo(
    () => [...new Set(talleres.map((t) => t.localidad).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")),
    [talleres]
  );

  const abiertosAhora = useMemo(
    () => (ahora ? talleres.filter((t) => estadoHorario(t.horario, ahora).estado === "abierto").length : null),
    [ahora, talleres]
  );

  const resultados = useMemo(() => {
    let lista = talleres
      .filter((t) => (!localidad || t.localidad === localidad) && (!soloAbiertos || estadoHorario(t.horario, ahora).estado === "abierto"))
      .map((t) => ({ taller: t, distancia: distanciaKm(usuario, t) }));
    if (orden === "cercanos" && usuario) lista = [...lista].sort((a, b) => (a.distancia ?? 999) - (b.distancia ?? 999));
    else if (orden === "abiertos" && ahora) {
      const peso = { abierto: 0, cita: 1, cerrado: 2 };
      lista = [...lista].sort(
        (a, b) => (peso[estadoHorario(a.taller.horario, ahora).estado] ?? 3) - (peso[estadoHorario(b.taller.horario, ahora).estado] ?? 3)
      );
    }
    return lista;
  }, [talleres, localidad, soloAbiertos, orden, usuario, ahora]);

  const visibles = resultados.slice(0, cantidad);
  const irAResultados = () => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const pedirUbicacion = () => {
    if (!navigator.geolocation) {
      setErrorUbicacion("Tu navegador no permite compartir la ubicación. Elige una localidad en los filtros.");
      return;
    }
    setUbicando(true);
    setErrorUbicacion("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUsuario({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setOrden("cercanos");
        setUbicando(false);
        irAResultados();
      },
      () => {
        setUbicando(false);
        setErrorUbicacion("No pudimos ver tu ubicación. Activa el permiso en tu navegador o elige una localidad.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const servicioEnTexto = servicio.label.toLowerCase();
  const n = resultados.length;
  const resumen = `${n} ${n === 1 ? "taller" : "talleres"}${localidad ? ` en ${nombreLocalidad(localidad)}` : ""}${
    soloAbiertos ? (n === 1 ? " abierto ahora" : " abiertos ahora") : ""
  }`;
  const filtrosActivos = [localidad, soloAbiertos].filter(Boolean).length;
  const otros = SERVICIOS_PAGINA.filter((s) => s.slug !== servicio.slug);
  const servicioCard = { label: servicio.label, claves: servicio.claves };

  return (
    <div className="bg-white text-[#0F1B33]">
      <Encabezado enInicio={false} />

      {/* ───────── Portada ───────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EEF4FF] to-white">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-[#407BFF]/10 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-8 sm:pb-10">
          <nav aria-label="Ruta" className="text-sm text-[#556070] flex flex-wrap items-center gap-1">
            <Link href="/" className="hover:text-[#2F6BFF]">Inicio</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <Link href="/#servicios" className="hover:text-[#2F6BFF]">Servicios</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span className="text-[#0F1B33] font-medium" aria-current="page">{servicio.label}</span>
          </nav>

          <div className="mt-6 flex items-start gap-4 sm:gap-6">
            <span className="hidden sm:grid shrink-0 w-20 h-20 rounded-2xl bg-white border border-[#DCE5F5] place-items-center shadow-[0_12px_32px_-16px_rgba(47,107,255,0.35)]">
              <img src={servicio.icono} alt="" width="48" height="48" />
            </span>
            <div className="max-w-3xl">
              <h1 className="text-[30px] leading-[1.1] sm:text-5xl sm:leading-[1.05] font-bold tracking-[-0.03em] text-balance">
                {servicio.titulo} en {ciudad}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#556070]">{intro}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={pedirUbicacion}
              disabled={ubicando}
              className={`h-11 px-4 rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#1F56D6] disabled:opacity-60 ${foco}`}
            >
              {ubicando ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <LocateFixed size={18} aria-hidden="true" />}
              {usuario ? "Ordenado por cercanía" : "Ver los más cercanos"}
            </button>
            <button
              type="button"
              disabled={!abiertosAhora}
              onClick={() => {
                setSoloAbiertos(true);
                irAResultados();
              }}
              className={`h-11 px-4 rounded-xl bg-white border border-[#DCE5F5] text-sm font-medium inline-flex items-center gap-2 enabled:hover:border-[#407BFF] enabled:hover:text-[#2F6BFF] disabled:cursor-default ${foco} ${
                abiertosAhora == null ? "invisible" : ""
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${abiertosAhora > 0 ? "bg-[#22C55E]" : "bg-[#94A3B8]"}`} aria-hidden="true" />
              {abiertosAhora > 0 ? `${abiertosAhora} abiertos ahora` : "Ahora no hay talleres abiertos"}
            </button>
          </div>
          {errorUbicacion && (
            <p role="alert" className="mt-2 text-sm text-[#B42318]">
              {errorUbicacion}
            </p>
          )}

          {/* Cambiar de servicio */}
          <div className="mt-7">
            <p className="text-sm text-[#556070] mb-3">Buscar otro servicio</p>
            <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
              {SERVICIOS_PAGINA.map((s) => {
                const activo = s.slug === servicio.slug;
                return (
                  <Link
                    key={s.slug}
                    href={urlServicio(s.slug)}
                    aria-current={activo ? "page" : undefined}
                    className={`shrink-0 inline-flex items-center gap-2 h-10 pl-1.5 pr-4 rounded-full border text-sm font-medium ${foco} ${
                      activo ? "bg-[#2F6BFF] border-[#2F6BFF] text-white" : "bg-white border-[#DCE5F5] text-[#0F1B33] hover:border-[#407BFF] hover:text-[#2F6BFF]"
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-full grid place-items-center overflow-hidden ${activo ? "bg-white" : "bg-[#EEF4FF]"}`}>
                      <img src={s.icono} alt="" width="20" height="20" loading="lazy" />
                    </span>
                    {s.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Resultados ───────── */}
      <section id="talleres" ref={resultadosRef} aria-labelledby="titulo-resultados" className="bg-[#F7FAFF] border-y border-[#E4EAF4] scroll-mt-16">
        <div className="sticky top-16 z-30 bg-[#F7FAFF]/95 backdrop-blur border-b border-[#E4EAF4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 id="titulo-resultados" className="text-base sm:text-lg font-semibold mr-auto" aria-live="polite">
              {resumen}
            </h2>
            <button
              type="button"
              onClick={() => setFiltrosAbiertos((v) => !v)}
              aria-expanded={filtrosAbiertos}
              className={`md:hidden h-10 px-3.5 rounded-xl border bg-white text-sm font-medium inline-flex items-center gap-2 ${
                filtrosActivos > 0 ? "border-[#407BFF] text-[#2F6BFF]" : "border-[#DCE5F5]"
              }`}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Filtros{filtrosActivos > 0 ? ` (${filtrosActivos})` : ""}
            </button>
            <div className={`${filtrosAbiertos ? "flex" : "hidden"} md:flex w-full md:w-auto flex-wrap items-center gap-2`}>
              {localidades.length > 1 && (
                <>
                  <label className="sr-only" htmlFor="filtro-localidad">Localidad</label>
                  <select
                    id="filtro-localidad"
                    value={localidad}
                    onChange={(e) => setLocalidad(e.target.value)}
                    className={`h-10 flex-1 md:flex-none rounded-xl border bg-white px-3 pr-8 text-sm ${localidad ? "border-[#407BFF] text-[#2F6BFF]" : "border-[#DCE5F5]"}`}
                  >
                    <option value="">Toda {ciudad}</option>
                    {localidades.map((l) => (
                      <option key={l} value={l}>{nombreLocalidad(l)}</option>
                    ))}
                  </select>
                </>
              )}
              <label className="sr-only" htmlFor="filtro-orden">Ordenar</label>
              <select
                id="filtro-orden"
                value={orden}
                onChange={(e) => (e.target.value === "cercanos" && !usuario ? pedirUbicacion() : setOrden(e.target.value))}
                className="h-10 flex-1 md:flex-none rounded-xl border border-[#DCE5F5] bg-white px-3 pr-8 text-sm"
              >
                <option value="recomendados">Recomendados</option>
                <option value="abiertos">Abiertos primero</option>
                <option value="cercanos">Más cerca de mí</option>
              </select>
              <button
                type="button"
                role="switch"
                aria-checked={soloAbiertos}
                onClick={() => setSoloAbiertos((v) => !v)}
                className={`h-10 px-3.5 rounded-xl border text-sm font-medium inline-flex items-center gap-2 ${
                  soloAbiertos ? "bg-[#EEF4FF] border-[#407BFF] text-[#2F6BFF]" : "bg-white border-[#DCE5F5]"
                }`}
              >
                <span className={`w-8 h-[18px] rounded-full p-0.5 transition-colors ${soloAbiertos ? "bg-[#2F6BFF]" : "bg-[#CBD5E1]"}`} aria-hidden="true">
                  <span className={`block w-[14px] h-[14px] rounded-full bg-white transition-transform motion-reduce:transition-none ${soloAbiertos ? "translate-x-[14px]" : ""}`} />
                </span>
                Abiertos ahora
              </button>
              {filtrosActivos > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalidad("");
                    setSoloAbiertos(false);
                  }}
                  className="h-10 px-2 text-sm font-medium text-[#2F6BFF] hover:underline"
                >
                  Quitar filtros
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10 lg:grid lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_480px] lg:gap-6">
          <div>
            {talleres.length === 0 ? (
              <div className="bg-white border border-[#E4EAF4] rounded-2xl px-6 py-12 text-center">
                <p className="text-lg font-semibold">Todavía no hay talleres de {servicioEnTexto} en Quarks</p>
                <p className="mt-1 text-[#556070]">Mira otros servicios o vuelve pronto: estamos sumando talleres a Quarks.</p>
                <Link href="/#talleres" className={`mt-5 inline-flex h-11 px-5 items-center rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold hover:bg-[#1F56D6] ${foco}`}>
                  Ver todos los talleres
                </Link>
              </div>
            ) : resultados.length === 0 ? (
              <div className="bg-white border border-[#E4EAF4] rounded-2xl px-6 py-12 text-center">
                <p className="text-lg font-semibold">No hay talleres con esos filtros</p>
                <p className="mt-1 text-[#556070]">Quita el filtro de abiertos ahora o prueba con otra localidad.</p>
                <button
                  type="button"
                  onClick={() => {
                    setLocalidad("");
                    setSoloAbiertos(false);
                  }}
                  className={`mt-5 h-11 px-5 rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold hover:bg-[#1F56D6] ${foco}`}
                >
                  Ver todos
                </button>
              </div>
            ) : (
              <>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {visibles.map(({ taller, distancia }, i) => (
                    <li key={taller.id || taller.userName}>
                      <TallerCard
                        taller={taller}
                        numero={i + 1}
                        ahora={ahora}
                        distancia={distancia}
                        servicioActivo={servicioCard}
                        destacado={destacadoId === taller.id}
                        onHover={setDestacadoId}
                      />
                    </li>
                  ))}
                </ul>
                {resultados.length > cantidad && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setCantidad((c) => c + POR_PAGINA)}
                      className={`h-11 px-6 rounded-xl border border-[#407BFF] bg-white text-[#2F6BFF] text-sm font-semibold hover:bg-[#EEF4FF] ${foco}`}
                    >
                      Ver más talleres
                    </button>
                    <p className="mt-2 text-sm text-[#556070]">
                      Viendo {visibles.length} de {resultados.length}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {talleres.length > 0 && (
            <div className={`${mapaAbierto ? "fixed inset-0 z-50 block" : "hidden"} lg:block lg:relative lg:inset-auto lg:z-auto`}>
              <div className="h-full lg:h-[calc(100vh-160px)] lg:sticky lg:top-[144px] lg:rounded-2xl lg:overflow-hidden lg:border lg:border-[#E4EAF4]">
                <MapaTalleres
                  talleres={visibles.map((r) => r.taller)}
                  destacadoId={destacadoId}
                  onSeleccionar={(id) => {
                    setDestacadoId(id);
                    const i = resultados.findIndex((r) => r.taller.id === id);
                    if (i >= cantidad) setCantidad(Math.ceil((i + 1) / POR_PAGINA) * POR_PAGINA);
                  }}
                  usuario={usuario}
                />
              </div>
            </div>
          )}
        </div>

        {resultados.length > 0 && (enLista || mapaAbierto) && (
          <button
            type="button"
            onClick={() => setMapaAbierto((v) => !v)}
            className={`lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 ${mapaAbierto ? "z-[1001]" : "z-40"} h-12 px-5 rounded-full bg-[#2F6BFF] text-white text-sm font-semibold shadow-[0_10px_30px_-8px_rgba(47,107,255,0.6)] inline-flex items-center gap-2`}
          >
            {mapaAbierto ? <List size={16} aria-hidden="true" /> : <IconoMapa size={16} aria-hidden="true" />}
            {mapaAbierto ? "Ver lista" : "Ver en el mapa"}
          </button>
        )}
      </section>

      {/* ───────── Cuándo ir al taller ───────── */}
      <section aria-labelledby="t-senales" className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 id="t-senales" className="text-2xl sm:text-[32px] sm:leading-tight font-bold tracking-[-0.02em]">
              ¿Cuándo buscar un taller de {servicioEnTexto}?
            </h2>
            <p className="mt-3 text-[#556070] text-base sm:text-lg">Estas señales indican que es momento de revisar el carro. Si notas alguna, escríbele a un taller y cuéntale lo que pasa.</p>
          </div>
          <ul className="grid gap-3">
            {servicio.senales.map((s) => (
              <li key={s} className="flex items-start gap-3 rounded-2xl bg-[#F5F8FF] px-4 py-4">
                <CheckCircle2 size={22} className="shrink-0 text-[#407BFF] mt-0.5" aria-hidden="true" />
                <span className="text-[15px] sm:text-base">{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────── Preguntas frecuentes ───────── */}
      {faqs.length > 0 && (
        <section aria-labelledby="t-preguntas" className="bg-[#F5F8FF]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <h2 id="t-preguntas" className="text-2xl sm:text-[32px] sm:leading-tight font-bold tracking-[-0.02em] text-center">
              Preguntas frecuentes sobre {servicioEnTexto}
            </h2>
            <div className="mt-10 space-y-3">
              {faqs.map((f, i) => (
                <details key={f.p} open={i === 0} className="group rounded-2xl bg-white border border-[#E4EAF4] open:border-[#BFD3FF]">
                  <summary className={`flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 sm:px-6 sm:py-5 font-semibold rounded-2xl [&::-webkit-details-marker]:hidden ${foco}`}>
                    {f.p}
                    <ChevronDown size={20} className="shrink-0 text-[#407BFF] transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                  </summary>
                  <p className="px-5 pb-5 sm:px-6 -mt-1 text-[#556070]">{f.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────── Otros servicios ───────── */}
      <section aria-labelledby="t-otros" className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <h2 id="t-otros" className="text-2xl sm:text-[32px] sm:leading-tight font-bold tracking-[-0.02em]">
            Otros servicios en {ciudad}
          </h2>
          <ul className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {otros.map((s) => (
              <li key={s.slug}>
                <Link
                  href={urlServicio(s.slug)}
                  className={`group h-full flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[#E4EAF4] bg-white p-3 sm:p-4 hover:border-[#407BFF] hover:bg-[#F7FAFF] ${foco}`}
                >
                  <span className="shrink-0 w-10 h-10 rounded-xl bg-[#EEF4FF] grid place-items-center">
                    <img src={s.icono} alt="" width="26" height="26" loading="lazy" />
                  </span>
                  <span className="text-[13px] sm:text-[15px] font-semibold leading-snug group-hover:text-[#2F6BFF] hyphens-auto [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                    {s.titulo}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────── Registro de talleres ───────── */}
      <section aria-labelledby="t-registro" className="bg-white pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-[#2F6BFF] px-6 py-10 sm:px-12 sm:py-12 md:flex md:items-center md:justify-between gap-10">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/10" />
            <div className="relative max-w-xl">
              <h2 id="t-registro" className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-white">
                ¿Tu taller hace {servicioEnTexto}?
              </h2>
              <p className="mt-2 text-white/90">Crea el perfil de tu taller y aparece en esta lista para los conductores de {ciudad}.</p>
            </div>
            <Link
              href="/registro"
              className="relative mt-6 md:mt-0 shrink-0 inline-flex h-12 px-7 items-center rounded-xl bg-white text-[#2F6BFF] font-semibold hover:bg-[#EEF4FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Registrar mi taller
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
