import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Search, LocateFixed, Map as IconoMapa, List, Loader2, SlidersHorizontal, Menu, X } from "lucide-react";
import TallerCard from "./TallerCard";
import {
  SeccionServicios,
  SeccionLocalidades,
  SeccionComoFunciona,
  SeccionHerramientas,
  SeccionGuias,
  SeccionPreguntas,
  SeccionTalleres,
} from "./Secciones";
import {
  TALLERES,
  SERVICIOS,
  SERVICIOS_DESTACADOS,
  LOCALIDADES,
  nombreLocalidad,
  normalizar,
  textoBuscable,
  tallerTieneServicio,
  ahoraEnBogota,
  estadoHorario,
  distanciaKm,
} from "./homeData";

const MapaTalleres = dynamic(() => import("./MapaTalleres"), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-[#EEF4FF] animate-pulse" />,
});

const POR_PAGINA = 12;
const INDICE_BUSQUEDA = TALLERES.map((t) => ({ taller: t, texto: textoBuscable(t) }));

const NAV = [
  { href: "#talleres", label: "Talleres" },
  { href: "#servicios", label: "Servicios" },
  { href: "#herramientas", label: "Herramientas" },
  { href: "#guias", label: "Guías" },
  { href: "#preguntas", label: "Preguntas" },
];

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";

function Encabezado() {
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-[#E4EAF4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <Link href="/" className={`inline-flex items-center gap-2 text-[#0F1B33] font-semibold text-lg rounded-lg ${foco}`}>
          <img src="/logo-quarks.svg" alt="" width="34" height="28" />
          Quarks
        </Link>
        <nav aria-label="Principal" className="hidden md:flex items-center gap-1">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className={`px-3 py-2 rounded-lg text-sm font-medium text-[#3B475C] hover:text-[#2F6BFF] hover:bg-[#F5F8FF] ${foco}`}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/registro"
            className={`hidden sm:inline-flex h-10 px-4 items-center rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold hover:bg-[#1F56D6] ${foco}`}
          >
            Registra tu taller
          </Link>
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-expanded={menu}
            aria-controls="menu-movil"
            className={`md:hidden w-10 h-10 rounded-xl grid place-items-center text-[#0F1B33] hover:bg-[#F5F8FF] ${foco}`}
          >
            {menu ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            <span className="sr-only">{menu ? "Cerrar menú" : "Abrir menú"}</span>
          </button>
        </div>
      </div>
      {menu && (
        <nav id="menu-movil" aria-label="Principal" className="md:hidden border-t border-[#E4EAF4] bg-white px-4 py-3">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setMenu(false)} className="block px-2 py-3 text-base font-medium text-[#0F1B33] border-b border-[#F1F5FC] last:border-0">
              {n.label}
            </a>
          ))}
          <Link href="/registro" className="mt-3 flex h-12 items-center justify-center rounded-xl bg-[#2F6BFF] text-white font-semibold">
            Registra tu taller
          </Link>
        </nav>
      )}
    </header>
  );
}

export default function HomeV2() {
  const router = useRouter();
  const resultadosRef = useRef(null);

  const [texto, setTexto] = useState("");
  const [servicio, setServicio] = useState("");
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
  const [listo, setListo] = useState(false);
  const [enLista, setEnLista] = useState(false);

  // El botón flotante del mapa solo aparece mientras se ve la lista de talleres
  useEffect(() => {
    const el = resultadosRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setEnLista(e.isIntersecting), { rootMargin: "-40% 0px -40% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // La hora se calcula en el navegador (evita diferencias con el HTML del servidor)
  useEffect(() => {
    setAhora(ahoraEnBogota());
    const id = setInterval(() => setAhora(ahoraEnBogota()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Leer filtros desde la URL (así se pueden compartir y el botón "atrás" funciona)
  useEffect(() => {
    if (!router.isReady || listo) return;
    const q = router.query;
    if (typeof q.q === "string") setTexto(q.q);
    if (typeof q.servicio === "string") {
      const s = SERVICIOS.find((x) => x.id === q.servicio || normalizar(x.slug) === normalizar(q.servicio.replace(/ /g, "-")));
      if (s) setServicio(s.id);
    }
    if (typeof q.localidad === "string" && LOCALIDADES.includes(q.localidad)) setLocalidad(q.localidad);
    if (q.abierto === "1") setSoloAbiertos(true);
    setListo(true);
  }, [router.isReady, router.query, listo]);

  // Escribir filtros en la URL
  useEffect(() => {
    if (!listo) return;
    const query = {};
    if (texto.trim()) query.q = texto.trim();
    if (servicio) query.servicio = servicio;
    if (localidad) query.localidad = localidad;
    if (soloAbiertos) query.abierto = "1";
    const t = setTimeout(() => router.replace({ pathname: "/", query }, undefined, { shallow: true, scroll: false }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto, servicio, localidad, soloAbiertos, listo]);

  useEffect(() => setCantidad(POR_PAGINA), [texto, servicio, localidad, soloAbiertos, orden]);

  // Bloquear el scroll de la página cuando el mapa ocupa toda la pantalla (celular)
  useEffect(() => {
    document.body.style.overflow = mapaAbierto ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mapaAbierto]);

  const servicioActivo = SERVICIOS.find((s) => s.id === servicio) || null;

  const abiertosAhora = useMemo(
    () => (ahora ? TALLERES.filter((t) => estadoHorario(t.horario, ahora).estado === "abierto").length : null),
    [ahora]
  );

  const resultados = useMemo(() => {
    const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
    let lista = INDICE_BUSQUEDA.filter(({ taller, texto: t }) => {
      if (palabras.length && !palabras.every((p) => t.includes(p))) return false;
      if (servicio && !tallerTieneServicio(taller, servicio)) return false;
      if (localidad && taller.localidad !== localidad) return false;
      if (soloAbiertos && estadoHorario(taller.horario, ahora).estado !== "abierto") return false;
      return true;
    }).map(({ taller }) => ({ taller, distancia: distanciaKm(usuario, taller) }));

    if (orden === "cercanos" && usuario) {
      lista = [...lista].sort((a, b) => (a.distancia ?? 999) - (b.distancia ?? 999));
    } else if (orden === "abiertos" && ahora) {
      const peso = { abierto: 0, cita: 1, cerrado: 2 };
      lista = [...lista].sort(
        (a, b) => (peso[estadoHorario(a.taller.horario, ahora).estado] ?? 3) - (peso[estadoHorario(b.taller.horario, ahora).estado] ?? 3)
      );
    }
    return lista;
  }, [texto, servicio, localidad, soloAbiertos, orden, usuario, ahora]);

  const visibles = resultados.slice(0, cantidad);
  const hayFiltros = Boolean(texto.trim() || servicio || localidad || soloAbiertos);

  const limpiar = () => {
    setTexto("");
    setServicio("");
    setLocalidad("");
    setSoloAbiertos(false);
  };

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

  const cambiarOrden = (valor) => {
    if (valor === "cercanos" && !usuario) {
      pedirUbicacion();
      return;
    }
    setOrden(valor);
  };

  const seleccionarDesdeMapa = (id) => {
    setDestacadoId(id);
    const i = resultados.findIndex((r) => r.taller.id === id);
    if (i >= cantidad) setCantidad(Math.ceil((i + 1) / POR_PAGINA) * POR_PAGINA);
  };

  // Frase de resultados en lenguaje natural
  const resumen = (() => {
    const n = resultados.length;
    let frase = `${n} ${n === 1 ? "taller" : "talleres"}`;
    if (servicioActivo) frase += ` de ${servicioActivo.label.toLowerCase()}`;
    frase += localidad ? ` en ${nombreLocalidad(localidad)}` : " en Bogotá";
    if (soloAbiertos) frase += n === 1 ? " abierto ahora" : " abiertos ahora";
    return frase;
  })();

  const filtrosActivos = [localidad, soloAbiertos].filter(Boolean).length;

  return (
    <div className="bg-white text-[#0F1B33]">
      <Encabezado />

      {/* ───────── Portada con buscador ───────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EEF4FF] to-white">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-[#407BFF]/10 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-10 sm:pt-16 sm:pb-14 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12 lg:items-center">
          <div>
            {/* Estado en vivo: talleres abiertos ahora (al tocarlo filtra) */}
            <button
              type="button"
              disabled={!abiertosAhora}
              onClick={() => {
                setSoloAbiertos(true);
                irAResultados();
              }}
              className={`inline-flex items-center gap-2 h-8 px-3 rounded-full bg-white border border-[#DCE5F5] text-sm font-medium text-[#3B475C] enabled:hover:border-[#407BFF] enabled:hover:text-[#2F6BFF] disabled:cursor-default ${foco} ${
                abiertosAhora == null ? "invisible" : ""
              }`}
            >
              <span className="relative flex w-2 h-2" aria-hidden="true">
                {abiertosAhora > 0 && <span className="absolute inset-0 rounded-full bg-[#22C55E] animate-ping opacity-60 motion-reduce:hidden" />}
                <span className={`relative w-2 h-2 rounded-full ${abiertosAhora > 0 ? "bg-[#22C55E]" : "bg-[#94A3B8]"}`} />
              </span>
              {abiertosAhora > 0
                ? `${abiertosAhora} talleres abiertos ahora`
                : "Ahora no hay talleres abiertos. Mira cuándo abren"}
            </button>

            <h1 className="mt-5 text-[32px] leading-[1.12] sm:text-5xl sm:leading-[1.05] lg:text-[56px] font-bold tracking-[-0.03em] text-balance max-w-3xl">
              Talleres mecánicos en Bogotá, cerca de ti
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#556070] max-w-xl">
              Compara horarios, servicios y calificaciones, y escríbele al taller por WhatsApp. Buscar es gratis.
            </p>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                irAResultados();
              }}
              className="mt-8 flex flex-col sm:flex-row gap-2 sm:gap-0 sm:rounded-2xl sm:border sm:border-[#DCE5F5] sm:bg-white sm:p-2 sm:shadow-[0_12px_32px_-16px_rgba(47,107,255,0.35)] sm:focus-within:border-[#407BFF] max-w-3xl"
            >
              <label className="relative flex-1 flex items-center rounded-xl border border-[#DCE5F5] sm:border-0 bg-white focus-within:border-[#407BFF]">
                <span className="sr-only">Qué necesita tu carro</span>
                <Search size={20} className="absolute left-4 text-[#407BFF]" aria-hidden="true" />
                <input
                  type="search"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder="Ej: frenos, aceite, nombre del taller"
                  className="w-full h-12 pl-12 pr-3 bg-transparent text-base outline-none placeholder:text-[#8A96AA]"
                  enterKeyHint="search"
                />
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={pedirUbicacion}
                  disabled={ubicando}
                  className={`flex-1 sm:flex-none h-12 px-4 rounded-xl border border-[#DCE5F5] sm:border-0 bg-white sm:bg-transparent text-sm font-medium text-[#0F1B33] inline-flex items-center justify-center gap-2 hover:text-[#2F6BFF] hover:bg-[#F5F8FF] disabled:opacity-60 ${foco}`}
                >
                  {ubicando ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <LocateFixed size={18} className="text-[#407BFF]" aria-hidden="true" />}
                  {usuario ? "Ubicación activa" : "Cerca de mí"}
                </button>
                <button type="submit" className={`flex-1 sm:flex-none h-12 px-7 rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold hover:bg-[#1F56D6] ${foco}`}>
                  Buscar
                </button>
              </div>
            </form>
            {errorUbicacion && (
              <p role="alert" className="mt-2 text-sm text-[#B42318]">
                {errorUbicacion}
              </p>
            )}

            {/* Servicios frecuentes */}
            <div className="mt-6">
              <p className="text-sm text-[#556070] mb-3">Servicios más buscados</p>
              <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto sm:flex-wrap pb-1" style={{ scrollbarWidth: "none" }}>
                {SERVICIOS.filter((s) => SERVICIOS_DESTACADOS.includes(s.id)).map((s) => {
                  const activo = servicio === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={activo}
                      onClick={() => {
                        setServicio(activo ? "" : s.id);
                        if (!activo) irAResultados();
                      }}
                      className={`shrink-0 inline-flex items-center gap-2 h-10 pl-1.5 pr-4 rounded-full border text-sm font-medium transition-colors ${foco} ${
                        activo ? "bg-[#2F6BFF] border-[#2F6BFF] text-white" : "bg-white border-[#DCE5F5] text-[#0F1B33] hover:border-[#407BFF] hover:text-[#2F6BFF]"
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-full grid place-items-center overflow-hidden ${activo ? "bg-white" : "bg-[#EEF4FF]"}`}>
                        <img src={s.icono} alt="" width="20" height="20" />
                      </span>
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ilustración y datos (solo escritorio) */}
          <div className="hidden lg:block">
            <div className="relative rounded-[28px] bg-white border border-[#E4EAF4] p-6 shadow-[0_24px_48px_-24px_rgba(47,107,255,0.35)]">
              <div className="rounded-2xl bg-[#EEF4FF] aspect-[4/3] grid place-items-center overflow-hidden">
                <img src="/taller-ilustration.webp" alt="" width="300" height="225" className="w-[82%] h-auto" />
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div>
                  <dt className="text-xs text-[#556070]">Talleres</dt>
                  <dd className="text-2xl font-bold text-[#0F1B33]">{TALLERES.length}</dd>
                </div>
                <div className="border-x border-[#E4EAF4]">
                  <dt className="text-xs text-[#556070]">Servicios</dt>
                  <dd className="text-2xl font-bold text-[#0F1B33]">{SERVICIOS.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#556070]">Localidades</dt>
                  <dd className="text-2xl font-bold text-[#0F1B33]">{LOCALIDADES.length}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Resultados ───────── */}
      <section id="talleres" ref={resultadosRef} aria-labelledby="titulo-resultados" className="bg-[#F7FAFF] border-y border-[#E4EAF4] scroll-mt-16">
        {/* Barra de filtros fija (debajo del encabezado) */}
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
              <label className="sr-only" htmlFor="filtro-servicio">Servicio</label>
              <select
                id="filtro-servicio"
                value={servicio}
                onChange={(e) => setServicio(e.target.value)}
                className={`h-10 flex-1 md:flex-none rounded-xl border bg-white px-3 pr-8 text-sm ${servicio ? "border-[#407BFF] text-[#2F6BFF]" : "border-[#DCE5F5]"}`}
              >
                <option value="">Todos los servicios</option>
                {SERVICIOS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>

              <label className="sr-only" htmlFor="filtro-localidad">Localidad</label>
              <select
                id="filtro-localidad"
                value={localidad}
                onChange={(e) => setLocalidad(e.target.value)}
                className={`h-10 flex-1 md:flex-none rounded-xl border bg-white px-3 pr-8 text-sm ${localidad ? "border-[#407BFF] text-[#2F6BFF]" : "border-[#DCE5F5]"}`}
              >
                <option value="">Toda Bogotá</option>
                {LOCALIDADES.map((l) => (
                  <option key={l} value={l}>{nombreLocalidad(l)}</option>
                ))}
              </select>

              <label className="sr-only" htmlFor="filtro-orden">Ordenar</label>
              <select
                id="filtro-orden"
                value={orden}
                onChange={(e) => cambiarOrden(e.target.value)}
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

              {hayFiltros && (
                <button type="button" onClick={limpiar} className="h-10 px-2 text-sm font-medium text-[#2F6BFF] hover:underline">
                  Quitar filtros
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10 lg:grid lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_480px] lg:gap-6">
          {/* Lista */}
          <div>
            {resultados.length === 0 ? (
              <div className="bg-white border border-[#E4EAF4] rounded-2xl px-6 py-12 text-center">
                <p className="text-lg font-semibold">No hay talleres con esos filtros</p>
                <p className="mt-1 text-[#556070]">
                  {soloAbiertos ? "Quita el filtro de abiertos ahora o prueba con otra localidad." : "Prueba con otra palabra o busca en toda Bogotá."}
                </p>
                <button type="button" onClick={limpiar} className={`mt-5 h-11 px-5 rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold hover:bg-[#1F56D6] ${foco}`}>
                  Ver todos los talleres
                </button>
              </div>
            ) : (
              <>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {visibles.map(({ taller, distancia }, i) => (
                    <li key={taller.id}>
                      <TallerCard
                        taller={taller}
                        numero={i + 1}
                        ahora={ahora}
                        distancia={distancia}
                        servicioActivo={servicioActivo}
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

          {/* Mapa: columna fija en escritorio, pantalla completa en celular */}
          <div className={`${mapaAbierto ? "fixed inset-0 z-50 block" : "hidden"} lg:block lg:relative lg:inset-auto lg:z-auto`}>
            <div className="h-full lg:h-[calc(100vh-160px)] lg:sticky lg:top-[144px] lg:rounded-2xl lg:overflow-hidden lg:border lg:border-[#E4EAF4]">
              <MapaTalleres talleres={visibles.map((r) => r.taller)} destacadoId={destacadoId} onSeleccionar={seleccionarDesdeMapa} usuario={usuario} />
            </div>
          </div>
        </div>

        {/* Botón flotante para celular */}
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

      <SeccionServicios />
      <SeccionLocalidades
        onElegir={(l) => {
          setLocalidad(l);
          irAResultados();
        }}
      />
      <SeccionComoFunciona />
      <SeccionHerramientas />
      <SeccionGuias />
      <SeccionPreguntas />
      <SeccionTalleres />
    </div>
  );
}
