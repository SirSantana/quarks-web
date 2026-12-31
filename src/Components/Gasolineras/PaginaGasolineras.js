// Página de precios de combustible por ciudad: resumen, lista ordenable y mapa.
import { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import { ChevronRight, LocateFixed, Search, Navigation, List, Map as MapaIcono, TrendingDown, TrendingUp, X } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import { distanciaKm, formatoDistancia, normalizar, SITE_URL } from "@/src/Components/HomeV2/utilsTaller";

const MapaGasolineras = dynamic(() => import("./MapaGasolineras"), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-[#EEF2F7] animate-pulse motion-reduce:animate-none" />,
});

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const COMBUSTIBLES = [
  { id: "corriente", label: "Corriente" },
  { id: "extra", label: "Extra" },
  { id: "diesel", label: "Diésel" },
];
const NIVEL = {
  bajo: { texto: "text-[#12805C]", fondo: "bg-[#E7F6EE]", punto: "bg-[#12805C]" },
  medio: { texto: "text-[#8A5A00]", fondo: "bg-[#FDF3DC]", punto: "bg-[#E8A317]" },
  alto: { texto: "text-[#C4320A]", fondo: "bg-[#FDECE6]", punto: "bg-[#C4320A]" },
};

const pesos = (n) => (n == null ? "" : "$" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."));

// El combustible viene en la URL (?combustible=extra); las direcciones viejas usaban "Corriente" o "diesel"
const combustibleDeUrl = (valor) => {
  const v = normalizar(String(valor || "").split(",")[0]);
  return COMBUSTIBLES.find((c) => c.id === v)?.id || null;
};

export default function PaginaGasolineras({ ciudad, ciudades, estaciones, actualizado, error }) {
  const router = useRouter();
  const disponibles = COMBUSTIBLES.filter((c) => estaciones.some((e) => e.precios[c.id]));
  const [combustible, setCombustible] = useState(disponibles[0]?.id || "corriente");
  const [orden, setOrden] = useState("precio");
  const [busqueda, setBusqueda] = useState("");
  const [seleccionada, setSeleccionada] = useState(null);
  const [ubicacion, setUbicacion] = useState(null);
  const [estadoUbicacion, setEstadoUbicacion] = useState("inicial");
  const [vista, setVista] = useState("lista");
  const [escritorio, setEscritorio] = useState(false);
  const listaRef = useRef(null);

  // En escritorio lista y mapa se ven juntos; en celular se alternan
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const cambiar = () => setEscritorio(mq.matches);
    cambiar();
    mq.addEventListener("change", cambiar);
    return () => mq.removeEventListener("change", cambiar);
  }, []);

  // Lee el combustible de la URL al cargar
  useEffect(() => {
    if (!router.isReady) return;
    const desdeUrl = combustibleDeUrl(router.query.combustible);
    if (desdeUrl && disponibles.some((c) => c.id === desdeUrl)) setCombustible(desdeUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady]);

  const elegirCombustible = (id) => {
    setCombustible(id);
    setSeleccionada(null);
    router.replace(id === disponibles[0]?.id ? ciudad.ruta : `${ciudad.ruta}?combustible=${id}`, undefined, { shallow: true, scroll: false });
  };

  // Precio del combustible elegido y cómo está frente al promedio (±1 % se considera "en el promedio")
  const { conPrecio, promedio, barata, cara } = useMemo(() => {
    const lista = estaciones.filter((e) => e.precios[combustible]).map((e) => ({ ...e, precio: e.precios[combustible] }));
    const prom = lista.length ? lista.reduce((s, e) => s + e.precio, 0) / lista.length : 0;
    const margen = prom * 0.01;
    const conNivel = lista.map((e) => ({ ...e, nivel: Math.abs(e.precio - prom) <= margen ? "medio" : e.precio < prom ? "bajo" : "alto", diferencia: Math.round(e.precio - prom) }));
    const ordenada = [...conNivel].sort((a, b) => a.precio - b.precio);
    return { conPrecio: conNivel, promedio: prom, barata: ordenada[0], cara: ordenada[ordenada.length - 1] };
  }, [estaciones, combustible]);

  const lista = useMemo(() => {
    const q = normalizar(busqueda);
    const filtrada = conPrecio
      .filter((e) => !q || normalizar(`${e.nombre} ${e.direccion}`).includes(q))
      .map((e) => ({ ...e, km: ubicacion ? distanciaKm({ lat: ubicacion[0], lng: ubicacion[1] }, e) : null }));
    return filtrada.sort((a, b) => (orden === "distancia" && ubicacion ? a.km - b.km : a.precio - b.precio || a.nombre.localeCompare(b.nombre)));
  }, [conPrecio, busqueda, orden, ubicacion]);

  const seleccionar = (id, origen) => {
    setSeleccionada((actual) => (actual === id && origen !== "mapa" ? null : id));
    if (origen === "mapa") {
      setVista("lista");
      requestAnimationFrame(() => document.getElementById(`estacion-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    }
  };

  const buscarCerca = () => {
    if (!navigator.geolocation) return setEstadoUbicacion("no-soportado");
    setEstadoUbicacion("buscando");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setUbicacion([p.coords.latitude, p.coords.longitude]);
        setOrden("distancia");
        setEstadoUbicacion("lista");
      },
      () => setEstadoUbicacion("error"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const combustibleLabel = COMBUSTIBLES.find((c) => c.id === combustible)?.label.toLowerCase();
  const ahorroTanque = barata && cara ? Math.round((cara.precio - barata.precio) * 10) : 0;
  const tituloSeo = `Precio de la gasolina hoy en ${ciudad.nombre}: ${conPrecio.length} estaciones Terpel | Quarks`;
  const descripcionSeo = promedio
    ? `Gasolina ${combustibleLabel} en ${ciudad.nombre}: promedio de ${pesos(promedio)} por galón en ${conPrecio.length} estaciones Terpel. Encuentra la más barata cerca de ti, con mapa y cómo llegar.`
    : `Precios de combustible en las estaciones Terpel de ${ciudad.nombre}, con mapa y cómo llegar.`;

  return (
    <>
      <Head>
        <title>{tituloSeo}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={descripcionSeo} />
        <link rel="canonical" href={`${SITE_URL}${ciudad.ruta}`} />
        <meta property="og:title" content={tituloSeo} />
        <meta property="og:description" content={descripcionSeo} />
        <meta property="og:url" content={`${SITE_URL}${ciudad.ruta}`} />
        <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
      </Head>

      <div className="bg-white text-[#0F1B33]">
        <Encabezado enInicio={false} />

        {/* ───────── Encabezado y resumen ───────── */}
        <header className="bg-[#F5F8FF]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-4 sm:pt-7 pb-6 sm:pb-10">
            <nav aria-label="Ruta" className="text-[13px] text-[#556070] flex flex-wrap items-center gap-1">
              <Link href="/" className="hover:text-[#2F6BFF]">Inicio</Link>
              <ChevronRight size={13} aria-hidden="true" className="text-[#9AA6B8]" />
              <span className="text-[#0F1B33]" aria-current="page">Precio de la gasolina</span>
            </nav>

            <div className="mt-5 sm:mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
              <div className="max-w-[760px]">
                <h1 className="text-[28px] sm:text-[40px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
                  Precio de la gasolina hoy en {ciudad.nombre}
                </h1>
                <p className="mt-2 sm:mt-3 text-[15px] sm:text-[17px] leading-relaxed text-[#556070]">
                  {conPrecio.length
                    ? `Precios por galón publicados por Terpel en sus ${estaciones.length} estaciones de ${ciudad.nombre}. Encuentra la más barata cerca de ti.`
                    : `Precios por galón publicados por Terpel en sus estaciones de ${ciudad.nombre}.`}
                </p>
              </div>
              {ciudades.length > 1 && (
                <div>
                  <label htmlFor="ciudad" className="block text-[13px] text-[#556070] mb-1.5 max-sm:sr-only">Ciudad</label>
                  <select
                    id="ciudad"
                    value={ciudad.slug}
                    onChange={(e) => router.push(ciudades.find((c) => c.slug === e.target.value)?.ruta || "/gasolineras")}
                    className={`h-10 sm:h-11 pl-3.5 sm:pl-4 pr-9 rounded-xl border border-[#DCE3EF] bg-white text-[14.5px] sm:text-[15px] text-[#0F1B33] ${foco}`}
                  >
                    {ciudades.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {disponibles.length > 0 && (
              <div className="mt-5 sm:mt-7 inline-flex p-1 rounded-full bg-white border border-[#E4EAF4]" role="tablist" aria-label="Combustible">
                {disponibles.map((c) => {
                  const activo = c.id === combustible;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="tab"
                      aria-selected={activo}
                      onClick={() => elegirCombustible(c.id)}
                      className={`h-9 sm:h-10 px-4 sm:px-5 rounded-full text-[14px] sm:text-[14.5px] transition-colors motion-reduce:transition-none ${foco} ${
                        activo ? "bg-[#2F6BFF] text-white font-medium" : "text-[#3B475C] hover:text-[#0F1B33]"
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            )}

            {promedio > 0 && (
              <dl className="mt-5 sm:mt-7 grid grid-cols-3 gap-px rounded-[16px] sm:rounded-[20px] overflow-hidden bg-[#E4EAF4] border border-[#E4EAF4]">
                <div className="bg-white px-3 sm:px-5 py-3 sm:py-5 min-w-0">
                  <dt className="text-[12px] sm:text-[13px] text-[#556070]">Promedio<span className="max-sm:hidden"> de {combustibleLabel}</span></dt>
                  <dd className="mt-1 text-[17px] sm:text-[26px] leading-tight font-medium tracking-[-0.02em] tabular-nums">
                    {pesos(promedio)} <span className="max-sm:block text-[12px] sm:text-[14px] font-normal text-[#556070]">por galón</span>
                  </dd>
                </div>
                {[
                  { e: barata, titulo: "Más barata", Icono: TrendingDown, color: "text-[#12805C]" },
                  { e: cara, titulo: "Más cara", Icono: TrendingUp, color: "text-[#C4320A]" },
                ].map(({ e, titulo, Icono, color }) => (
                  <div key={titulo} className="bg-white px-3 sm:px-5 py-3 sm:py-5 min-w-0">
                    <dt className={`text-[12px] sm:text-[13px] flex items-center gap-1 sm:gap-1.5 ${color}`}>
                      <Icono size={14} aria-hidden="true" className="shrink-0" /> <span className="truncate sm:hidden">{titulo}</span>
                      <span className="truncate max-sm:hidden">La {titulo.toLowerCase()}</span>
                    </dt>
                    <dd className="mt-1">
                      <span className="text-[17px] sm:text-[26px] leading-tight font-medium tracking-[-0.02em] tabular-nums">{pesos(e?.precio)}</span>
                      <button
                        type="button"
                        onClick={() => e && seleccionar(e.id)}
                        className={`block max-w-full truncate text-left text-[12px] sm:text-[14px] text-[#2F6BFF] hover:underline underline-offset-4 ${foco}`}
                      >
                        {e?.nombre}
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {ahorroTanque > 0 && (
              <p className="mt-3 sm:mt-4 text-[13px] sm:text-[14px] text-[#556070]">
                Llenar 10 galones cuesta {pesos(ahorroTanque)} menos en la más barata que en la más cara.
              </p>
            )}
          </div>
        </header>

        <main className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-20">
          {error || !conPrecio.length ? (
            <div className="rounded-[20px] bg-[#F5F8FF] px-6 py-10 text-center">
              <p className="text-[18px] font-medium">No pudimos traer los precios en este momento</p>
              <p className="mt-2 text-[15px] text-[#556070]">Terpel no respondió. Vuelve a intentarlo en unos minutos.</p>
              <button type="button" onClick={() => router.replace(router.asPath)} className={`mt-5 h-11 px-5 rounded-[12px] bg-[#2F6BFF] text-white text-[15px] font-medium ${foco}`}>
                Intentar de nuevo
              </button>
            </div>
          ) : (
            <>
              {/* Lista o mapa (celular) */}
              <div className="lg:hidden mb-4 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F9]" role="tablist" aria-label="Vista">
                {[
                  { id: "lista", label: "Lista", Icono: List },
                  { id: "mapa", label: "Mapa", Icono: MapaIcono },
                ].map(({ id, label, Icono }) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={vista === id}
                    onClick={() => setVista(id)}
                    className={`h-10 rounded-full text-[14.5px] inline-flex items-center justify-center gap-2 ${foco} ${vista === id ? "bg-white shadow-sm font-medium text-[#0F1B33]" : "text-[#556070]"}`}
                  >
                    <Icono size={16} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>

              <div className="lg:grid lg:grid-cols-[400px_minmax(0,1fr)] rounded-[20px] border border-[#E4EAF4] overflow-hidden h-[72vh] min-h-[520px] max-h-[820px]">
                {/* ── Lista ── */}
                <section aria-label="Estaciones" className={`${vista === "lista" ? "flex" : "hidden"} lg:flex flex-col min-h-0 h-full bg-white lg:border-r border-[#E4EAF4]`}>
                  <div className="p-4 border-b border-[#EEF1F6] space-y-3">
                    <div className="relative">
                      <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9AA6B8] pointer-events-none" aria-hidden="true" />
                      <label htmlFor="buscar-estacion" className="sr-only">Buscar estación o dirección</label>
                      <input
                        id="buscar-estacion"
                        type="search"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar estación o dirección"
                        className="w-full h-11 pl-10 pr-9 rounded-xl border border-[#DCE3EF] text-[15px] placeholder:text-[#9AA6B8] focus:outline-none focus:border-[#407BFF] focus:ring-4 focus:ring-[#407BFF]/15"
                      />
                      {busqueda && (
                        <button type="button" onClick={() => setBusqueda("")} aria-label="Borrar búsqueda" className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center text-[#556070]">
                          <X size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] text-[#556070] whitespace-nowrap">
                        {lista.length} {lista.length === 1 ? "estación" : "estaciones"}
                      </p>
                      <div className="flex items-center gap-1 text-[13px]" role="group" aria-label="Ordenar">
                        <button
                          type="button"
                          aria-pressed={orden === "precio"}
                          onClick={() => setOrden("precio")}
                          className={`h-8 px-3 rounded-full whitespace-nowrap ${foco} ${orden === "precio" ? "bg-[#2F6BFF] text-white font-medium" : "text-[#3B475C] hover:bg-[#F1F4F9]"}`}
                        >
                          Más baratas
                        </button>
                        <button
                          type="button"
                          aria-pressed={orden === "distancia"}
                          onClick={() => (ubicacion ? setOrden("distancia") : buscarCerca())}
                          className={`h-8 px-3 rounded-full whitespace-nowrap inline-flex items-center gap-1.5 ${foco} ${orden === "distancia" && ubicacion ? "bg-[#2F6BFF] text-white font-medium" : "text-[#3B475C] hover:bg-[#F1F4F9]"}`}
                        >
                          <LocateFixed size={14} aria-hidden="true" />
                          {estadoUbicacion === "buscando" ? "Buscando…" : "Más cerca"}
                        </button>
                      </div>
                    </div>
                    {(estadoUbicacion === "error" || estadoUbicacion === "no-soportado") && (
                      <p role="alert" className="text-[13px] text-[#B42318]">
                        No pudimos ver tu ubicación. Activa el permiso en tu navegador e inténtalo de nuevo.
                      </p>
                    )}
                  </div>

                  <ul ref={listaRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    {lista.map((e, i) => {
                      const activo = seleccionada === e.id;
                      const n = NIVEL[e.nivel];
                      return (
                        <li key={e.id} id={`estacion-${e.id}`} className={`border-b border-[#F0F3F9] ${activo ? "bg-[#F5F8FF]" : ""}`}>
                          <button
                            type="button"
                            onClick={() => seleccionar(e.id)}
                            aria-expanded={activo}
                            className={`w-full text-left px-4 py-3.5 flex items-start gap-3 hover:bg-[#F8FAFD] ${foco}`}
                          >
                            <span className="mt-0.5 w-6 text-[12px] text-[#9AA6B8] tabular-nums shrink-0">{orden === "precio" && !busqueda ? i + 1 : ""}</span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-[15px] font-medium leading-snug text-[#0F1B33]">{e.nombre}</span>
                              <span className="block text-[13px] text-[#556070] truncate">{e.direccion}</span>
                              {e.km != null && <span className="block text-[13px] text-[#2F6BFF]">{formatoDistancia(e.km)}</span>}
                            </span>
                            <span className="text-right shrink-0">
                              <span className="block text-[16px] font-medium tabular-nums text-[#0F1B33]">{pesos(e.precio)}</span>
                              <span className={`mt-0.5 inline-block px-1.5 rounded-md text-[12px] tabular-nums ${n.texto} ${n.fondo}`}>
                                {e.nivel === "medio" ? "Promedio" : `${e.diferencia > 0 ? "+" : "−"}${pesos(Math.abs(e.diferencia))}`}
                              </span>
                            </span>
                          </button>

                          {activo && (
                            <div className="px-4 pb-4 sm:pl-[52px]">
                              <dl className="grid grid-cols-3 gap-2">
                                {COMBUSTIBLES.map((c) => (
                                  <div key={c.id} className={`rounded-xl px-3 py-2 ${c.id === combustible ? "bg-white border border-[#2F6BFF]/30" : "bg-white border border-[#E4EAF4]"}`}>
                                    <dt className="text-[12px] text-[#556070]">{c.label}</dt>
                                    <dd className="text-[14px] font-medium tabular-nums">{e.precios[c.id] ? pesos(e.precios[c.id]) : "No vende"}</dd>
                                  </div>
                                ))}
                              </dl>
                              {e.servicios.length > 0 && (
                                <p className="mt-3 text-[13px] text-[#556070]">
                                  <span className="text-[#0F1B33]">Tiene:</span> {e.servicios.join(", ")}
                                </p>
                              )}
                              <div className="mt-3 flex flex-wrap gap-2">
                                <a
                                  href={`https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`h-10 px-4 rounded-[12px] bg-[#2F6BFF] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 hover:bg-[#1F56D6] max-sm:flex-1 ${foco}`}
                                >
                                  <Navigation size={15} aria-hidden="true" /> Cómo llegar
                                </a>
                                <a
                                  href={`https://waze.com/ul?ll=${e.lat},${e.lng}&navigate=yes`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`h-10 px-4 rounded-[12px] border border-[#D5DEEE] bg-white text-[14px] font-medium inline-flex items-center justify-center hover:border-[#C5CFDF] max-sm:flex-1 ${foco}`}
                                >
                                  Abrir en Waze
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setVista("mapa")}
                                  className={`lg:hidden h-10 px-4 rounded-[12px] border border-[#D5DEEE] bg-white text-[14px] font-medium max-sm:w-full ${foco}`}
                                >
                                  Ver en el mapa
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                    {lista.length === 0 && (
                      <li className="px-6 py-10 text-center text-[15px] text-[#556070]">
                        Ninguna estación coincide con “{busqueda}”.
                      </li>
                    )}
                  </ul>
                </section>

                {/* ── Mapa ── */}
                <section aria-label="Mapa de estaciones" className={`${vista === "mapa" ? "block" : "hidden"} lg:block relative h-full min-h-0`}>
                  <MapaGasolineras estaciones={conPrecio} seleccionada={seleccionada} onSeleccionar={seleccionar} ubicacion={ubicacion} visible={escritorio || vista === "mapa"} />
                  <button
                    type="button"
                    onClick={buscarCerca}
                    className={`absolute top-3 left-3 z-[500] h-10 px-4 rounded-full bg-white text-[14px] font-medium shadow-[0_2px_8px_rgba(15,27,51,0.18)] inline-flex items-center gap-2 hover:text-[#2F6BFF] ${foco}`}
                  >
                    <LocateFixed size={16} aria-hidden="true" /> {estadoUbicacion === "buscando" ? "Buscando…" : "Cerca de mí"}
                  </button>
                  <ul className="absolute bottom-3 left-3 z-[500] flex flex-wrap gap-x-3 gap-y-1 rounded-xl bg-white/95 px-3 py-2 text-[12px] text-[#3B475C] shadow-[0_2px_8px_rgba(15,27,51,0.12)]" aria-label="Colores del mapa">
                    {[
                      ["bajo", "Más barata que el promedio"],
                      ["medio", "En el promedio"],
                      ["alto", "Más cara"],
                    ].map(([nivel, texto]) => (
                      <li key={nivel} className="inline-flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${NIVEL[nivel].punto}`} aria-hidden="true" /> {texto}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
              {actualizado && <p className="mt-3 text-[13px] text-[#556070]">Precios consultados a Terpel {actualizado.replace(/\.$/, "")}.</p>}
            </>
          )}

          {/* ───────── Información ───────── */}
          <div className="mt-16 grid md:grid-cols-2 gap-x-16 gap-y-12 max-w-[1000px]">
            <section>
              <h2 className="text-[19px] sm:text-[22px] font-medium tracking-[-0.018em]">¿De dónde salen estos precios?</h2>
              <p className="mt-3 text-[16px] leading-[1.7] text-[#3B475C]">
                Son los precios por galón que Terpel publica para cada una de sus estaciones. Pueden cambiar sin aviso, así que confírmalos en la bomba antes de tanquear. Por ahora solo mostramos estaciones Terpel.
              </p>
            </section>
            <section>
              <h2 className="text-[19px] sm:text-[22px] font-medium tracking-[-0.018em]">Cómo leer los colores</h2>
              <p className="mt-3 text-[16px] leading-[1.7] text-[#3B475C]">
                Verde es más barata que el promedio de {ciudad.nombre}, blanco está en el promedio (menos de 1 % de diferencia) y rojo es más cara. Al lado de cada precio ves cuánto más o menos cuesta el galón frente al promedio.
              </p>
            </section>
            <section className="md:col-span-2">
              <h2 className="text-[19px] sm:text-[22px] font-medium tracking-[-0.018em]">Antes de salir</h2>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {[
                  ["/pico-y-placa-hoy", "Pico y placa hoy"],
                  ["/calculadora-de-combustible", "Calculadora de combustible"],
                  ["/", "Talleres mecánicos en Bogotá"],
                ].map(([href, texto]) => (
                  <li key={href}>
                    <Link href={href} className={`h-11 px-4 rounded-full border border-[#DCE3EF] text-[14.5px] inline-flex items-center gap-1.5 hover:border-[#C5CFDF] hover:text-[#2F6BFF] ${foco}`}>
                      {texto} <ChevronRight size={15} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </main>
      </div>
      <FooterV2 />
    </>
  );
}
