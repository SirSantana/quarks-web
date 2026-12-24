// "Cotiza con varios talleres": la persona cuenta qué necesita, qué carro tiene y dónde está,
// y elige hasta 3 talleres que hacen ese trabajo. Se registra una solicitud por taller.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client";
import { ArrowLeft, Check, MapPin, Star, Info } from "lucide-react";
import { CREATE_SOLICITUD_SERVICIO } from "@/graphql/mutations";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import { nombreLocalidad, formatoDistancia } from "@/src/Components/HomeV2/utilsTaller";
import { ofreceServicio, servicioPorSlug } from "@/src/Components/Servicios/serviciosData";
import {
  SERVICIOS_COTIZAR,
  TRABAJOS,
  EJEMPLOS,
  EJEMPLO_GENERAL,
  MARCAS,
  ANIOS,
  URGENCIAS,
  MAX_TALLERES,
  armarDescripcion,
  vehiculoTexto,
  whatsappCotizacion,
} from "./cotizarData";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const campo = `w-full h-12 px-4 rounded-xl border border-[#DCE5F5] bg-white text-[16px] text-[#0F1B33] focus:outline-none focus:border-[#407BFF] focus:ring-2 focus:ring-[#407BFF]/20`;
const etiqueta = "block text-sm font-semibold text-[#0F1B33] mb-2";
const PASOS = ["Qué necesitas", "Tu carro", "Talleres"];

function WhatsappIcono() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" />
    </svg>
  );
}

function Error({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-2 text-sm text-[#B42318]">
      {children}
    </p>
  );
}

export default function CotizarVarios({ actual = null, servicioInicial = "", localidades = [] }) {
  const LOCALIDADES = localidades;
  const [paso, setPaso] = useState(1);
  const [errores, setErrores] = useState({});
  const [f, setF] = useState({
    servicio: servicioPorSlug(servicioInicial)?.slug || "",
    trabajos: [],
    detalle: "",
    marca: "",
    modelo: "",
    anio: "",
    kilometraje: "",
    localidad: actual?.localidad && LOCALIDADES.includes(actual.localidad) ? actual.localidad : "",
    urgencia: "",
    celular: "",
    indicativo: "+57",
    nombre: "",
    autorizaSeguimiento: false,
  });
  const [sugeridos, setSugeridos] = useState({ estado: "inicial", lista: [] });
  const [elegidos, setElegidos] = useState([]);
  const [envio, setEnvio] = useState({ estado: "inicial", ok: [], fallidos: [] });
  const [crearSolicitud] = useMutation(CREATE_SOLICITUD_SERVICIO);

  const servicio = useMemo(() => SERVICIOS_COTIZAR.find((s) => s.slug === f.servicio) || null, [f.servicio]);
  const actualOfrece = Boolean(actual && servicio && ofreceServicio(actual, servicio));
  const cambiar = (campoNombre, valor) => {
    setF((prev) => ({ ...prev, [campoNombre]: valor }));
    setErrores((prev) => ({ ...prev, [campoNombre]: null }));
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [paso, envio.estado]);

  // Busca los talleres al llegar al paso 3 (o si cambió el servicio o la zona)
  const claveBusqueda = `${f.servicio}|${f.localidad}`;
  useEffect(() => {
    if (paso !== 3 || !servicio) return;
    let cancelado = false;
    setSugeridos({ estado: "cargando", lista: [] });
    const params = new URLSearchParams({ servicio: servicio.slug, localidad: f.localidad || "" });
    if (actual?.userName) params.set("excluir", actual.userName);
    if (actual?.lat && actual?.lng) {
      params.set("lat", actual.lat);
      params.set("lng", actual.lng);
    }
    fetch(`/api/cotizar/talleres?${params}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (cancelado) return;
        const lista = d.talleres || [];
        setSugeridos({ estado: "listo", lista });
        const inicial = [...(actual && actualOfrece ? [actual.id] : []), ...lista.map((t) => t.id)].slice(0, MAX_TALLERES);
        setElegidos(inicial);
      })
      .catch(() => !cancelado && setSugeridos({ estado: "error", lista: [] }));
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso, claveBusqueda]);

  const opciones = useMemo(() => {
    const lista = sugeridos.lista.map((t) => ({ ...t, esActual: false }));
    return actual ? [{ ...actual, esActual: true }, ...lista] : lista;
  }, [sugeridos.lista, actual]);

  const alternar = (id) => {
    setErrores((prev) => ({ ...prev, talleres: null }));
    setElegidos((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_TALLERES ? prev : [...prev, id]));
  };

  // ── Validación por paso ──
  function validar(n) {
    const e = {};
    if (n === 1) {
      if (!servicio) e.servicio = "Elige el servicio que necesitas.";
      else if (!f.trabajos.length && f.detalle.trim().length < 10) e.detalle = "Marca al menos una opción o cuéntanos en pocas palabras qué pasa.";
    }
    if (n === 2) {
      if (!f.marca) e.marca = "Elige la marca.";
      if (!f.modelo.trim()) e.modelo = "Escribe el modelo, por ejemplo Spark o Duster.";
      if (!f.anio) e.anio = "Elige el año.";
      if (!f.localidad) e.localidad = "Elige la zona donde quieres el servicio.";
      if (!f.urgencia) e.urgencia = "Dinos para cuándo lo necesitas.";
    }
    if (n === 3) {
      if (!elegidos.length) e.talleres = "Elige al menos un taller.";
      const digitos = f.celular.replace(/\D/g, "");
      if (digitos.length < 10) e.celular = "Escribe un celular de 10 dígitos para que el taller te responda.";
    }
    setErrores(e);
    return Object.keys(e).length === 0;
  }

  const siguiente = () => validar(paso) && setPaso((p) => p + 1);

  async function enviar() {
    if (!validar(3)) return;
    setEnvio({ estado: "enviando", ok: [], fallidos: [] });
    const destino = opciones.filter((t) => elegidos.includes(t.id));
    const descripcion = armarDescripcion(f, servicio, destino.length);
    const resultados = await Promise.allSettled(
      destino.map((t) =>
        crearSolicitud({
          variables: {
            almacen: t.id,
            servicios: [servicio.label],
            marca: f.marca,
            referencia: [f.modelo.trim(), f.anio].filter(Boolean).join(" "),
            descripcion,
            celular: f.celular.replace(/\D/g, ""),
            indicativo: f.indicativo,
            nombre: f.nombre.trim() || undefined,
          },
        })
      )
    );
    const ok = destino.filter((_, i) => resultados[i].status === "fulfilled");
    const fallidos = destino.filter((_, i) => resultados[i].status === "rejected");
    setEnvio({ estado: ok.length ? "enviado" : "error", ok, fallidos });
  }

  // ───────── Pantalla final ─────────
  if (envio.estado === "enviado") {
    return (
      <div className="bg-[#F7FAFF] text-[#0F1B33] min-h-screen">
        <Encabezado enInicio={false} />
        <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="w-12 h-12 rounded-full bg-[#E7F6EC] text-[#1E7B3C] grid place-items-center">
            <Check size={26} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] leading-tight">
            Tu solicitud llegó a {envio.ok.length} {envio.ok.length === 1 ? "taller" : "talleres"}
          </h1>
          <p className="mt-3 text-[17px] text-[#556070]">
            Para que te respondan más rápido, escríbele a cada uno por WhatsApp. El mensaje ya va con todo lo que necesitan para darte un precio.
          </p>

          <ul className="mt-8 grid gap-3">
            {envio.ok.map((t) => (
              <li key={t.id} className="bg-white rounded-2xl border border-[#E4EAF4] p-4 flex items-center gap-3">
                {t.fotoperfil ? (
                  <img src={t.fotoperfil} alt="" className="w-12 h-12 rounded-full object-cover bg-[#EEF4FF]" />
                ) : (
                  <span className="w-12 h-12 rounded-full bg-[#EEF4FF]" aria-hidden="true" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{t.nombre}</p>
                  {t.localidad && <p className="text-sm text-[#556070]">{nombreLocalidad(t.localidad)}</p>}
                </div>
                <a
                  href={whatsappCotizacion(t, f, servicio)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Escribir a ${t.nombre} por WhatsApp`}
                  className={`h-11 px-4 rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#1F56D6] shrink-0 ${foco}`}
                >
                  <WhatsappIcono /> <span className="hidden sm:inline">Escribir</span>
                </a>
              </li>
            ))}
          </ul>

          {envio.fallidos.length > 0 && (
            <p className="mt-4 text-sm text-[#B42318]">
              No pudimos registrar la solicitud para {envio.fallidos.map((t) => t.nombre).join(", ")}. Puedes escribirles directamente desde su perfil.
            </p>
          )}

          <div className="mt-8 bg-white rounded-2xl border border-[#E4EAF4] p-5">
            <h2 className="font-semibold">Cuando te respondan, compara bien</h2>
            <ul className="mt-3 grid gap-2 text-[15px] text-[#3B475C]">
              <li>Pide el precio del repuesto y el de la mano de obra por separado.</li>
              <li>Pregunta si el repuesto es original, homologado o genérico, y cuánta garantía dan.</li>
              <li>Si te dan precios muy distintos, pregunta qué incluye cada uno antes de decidir.</li>
            </ul>
            {f.autorizaSeguimiento && (
              <p className="mt-4 pt-4 border-t border-[#EEF2F8] text-[15px] text-[#3B475C]">
                En dos días te escribimos por WhatsApp para saber si te respondieron y cuánto te cotizaron.
              </p>
            )}
          </div>

          <Link href="/" className={`mt-8 inline-flex h-11 px-5 rounded-xl border border-[#DCE5F5] text-sm font-semibold items-center hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}>
            Volver al inicio
          </Link>
        </main>
      </div>
    );
  }

  // ───────── Formulario ─────────
  return (
    <div className="bg-[#F7FAFF] text-[#0F1B33] min-h-screen">
      <Encabezado enInicio={false} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {paso === 1 && (
          <>
            <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] leading-tight text-balance">Pide precio a varios talleres a la vez</h1>
            <p className="mt-3 text-[17px] text-[#556070]">
              Cuéntanos qué necesita tu carro y elige hasta {MAX_TALLERES} talleres que hagan ese trabajo. Es gratis y toma un minuto.
            </p>
          </>
        )}

        {/* Progreso */}
        <div className={paso === 1 ? "mt-7" : ""}>
          <p className="text-sm font-medium text-[#556070]">
            Paso {paso} de {PASOS.length}: {PASOS[paso - 1]}
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-[#E4EAF4] overflow-hidden" aria-hidden="true">
            <div className="h-full bg-[#2F6BFF] rounded-full transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(paso / PASOS.length) * 100}%` }} />
          </div>
        </div>

        {actual && paso === 1 && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl bg-white border border-[#E4EAF4] p-4">
            {actual.fotoperfil && <img src={actual.fotoperfil} alt="" className="w-10 h-10 rounded-full object-cover bg-[#EEF4FF]" />}
            <p className="text-[15px] text-[#3B475C]">
              Venías viendo <strong className="text-[#0F1B33]">{actual.nombre}</strong>. Lo puedes incluir junto con otros talleres que hagan el mismo trabajo.
            </p>
          </div>
        )}

        <div className="mt-6 bg-white rounded-2xl border border-[#E4EAF4] p-5 sm:p-7">
          {/* ── Paso 1 ── */}
          {paso === 1 && (
            <>
              <fieldset>
                <legend className={etiqueta}>¿Qué servicio necesitas?</legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SERVICIOS_COTIZAR.map((s) => {
                    const activo = f.servicio === s.slug;
                    return (
                      <button
                        key={s.slug}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => {
                          setF((prev) => ({ ...prev, servicio: s.slug, trabajos: prev.servicio === s.slug ? prev.trabajos : [] }));
                          setErrores((prev) => ({ ...prev, servicio: null, detalle: null }));
                        }}
                        className={`min-h-12 px-3 py-2 rounded-xl border text-left text-[15px] font-medium transition-colors ${foco} ${
                          activo ? "border-[#2F6BFF] bg-[#EEF4FF] text-[#1F4FCC]" : "border-[#DCE5F5] text-[#3B475C] hover:border-[#407BFF]"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                <Error>{errores.servicio}</Error>
              </fieldset>

              {servicio && (
                <>
                  <fieldset className="mt-7">
                    <legend className={etiqueta}>¿Qué le pasa o qué quieres hacerle?</legend>
                    <p className="-mt-1 mb-3 text-sm text-[#556070]">Marca todas las que apliquen.</p>
                    <div className="flex flex-wrap gap-2">
                      {(TRABAJOS[servicio.slug] || []).map((t) => {
                        const activo = f.trabajos.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            aria-pressed={activo}
                            onClick={() => {
                              cambiar("trabajos", activo ? f.trabajos.filter((x) => x !== t) : [...f.trabajos, t]);
                              setErrores((prev) => ({ ...prev, detalle: null }));
                            }}
                            className={`min-h-10 px-3.5 py-1.5 rounded-full border text-sm font-medium inline-flex items-center gap-1.5 ${foco} ${
                              activo ? "border-[#2F6BFF] bg-[#2F6BFF] text-white" : "border-[#DCE5F5] text-[#3B475C] hover:border-[#407BFF]"
                            }`}
                          >
                            {activo && <Check size={14} aria-hidden="true" />}
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="mt-6">
                    <label htmlFor="detalle" className={etiqueta}>
                      Cuéntale al taller qué pasa <span className="font-normal text-[#556070]">(opcional si marcaste arriba)</span>
                    </label>
                    <textarea
                      id="detalle"
                      rows={3}
                      maxLength={600}
                      value={f.detalle}
                      onChange={(e) => cambiar("detalle", e.target.value)}
                      placeholder={EJEMPLOS[servicio.slug] || EJEMPLO_GENERAL}
                      className={`${campo} h-auto py-3 resize-y`}
                    />
                    <Error>{errores.detalle}</Error>
                  </div>

                  <p className="mt-5 text-sm text-[#556070]">
                    ¿No sabes qué tiene tu carro?{" "}
                    <Link href="/diagnostico" className="text-[#2F6BFF] font-medium underline underline-offset-2">
                      Haz el diagnóstico gratis
                    </Link>{" "}
                    y vuelve con una idea más clara.
                  </p>
                </>
              )}
            </>
          )}

          {/* ── Paso 2 ── */}
          {paso === 2 && (
            <>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="marca" className={etiqueta}>Marca</label>
                  <select id="marca" value={f.marca} onChange={(e) => cambiar("marca", e.target.value)} className={campo}>
                    <option value="">Elige la marca</option>
                    {MARCAS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <Error>{errores.marca}</Error>
                </div>
                <div>
                  <label htmlFor="modelo" className={etiqueta}>Modelo</label>
                  <input id="modelo" value={f.modelo} onChange={(e) => cambiar("modelo", e.target.value)} placeholder="Ej.: Spark GT, Duster, Mazda 3" className={campo} maxLength={60} />
                  <Error>{errores.modelo}</Error>
                </div>
                <div>
                  <label htmlFor="anio" className={etiqueta}>Año</label>
                  <select id="anio" value={f.anio} onChange={(e) => cambiar("anio", e.target.value)} className={campo}>
                    <option value="">Elige el año</option>
                    {ANIOS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                  <Error>{errores.anio}</Error>
                </div>
                <div>
                  <label htmlFor="km" className={etiqueta}>
                    Kilometraje <span className="font-normal text-[#556070]">(opcional)</span>
                  </label>
                  <input
                    id="km"
                    inputMode="numeric"
                    value={f.kilometraje}
                    onChange={(e) => cambiar("kilometraje", e.target.value.replace(/[^\d.]/g, "").slice(0, 9))}
                    placeholder="Ej.: 85.000"
                    className={campo}
                  />
                </div>
              </div>

              <div className="mt-6">
                <label htmlFor="localidad" className={etiqueta}>¿En qué zona de Bogotá quieres el servicio?</label>
                <select id="localidad" value={f.localidad} onChange={(e) => cambiar("localidad", e.target.value)} className={campo}>
                  <option value="">Elige la localidad</option>
                  {LOCALIDADES.map((l) => (
                    <option key={l} value={l}>{nombreLocalidad(l)}</option>
                  ))}
                </select>
                <Error>{errores.localidad}</Error>
              </div>

              <fieldset className="mt-6">
                <legend className={etiqueta}>¿Para cuándo lo necesitas?</legend>
                <div className="grid sm:grid-cols-3 gap-2">
                  {URGENCIAS.map((u) => {
                    const activo = f.urgencia === u.id;
                    return (
                      <label
                        key={u.id}
                        className={`min-h-12 px-3.5 py-2.5 rounded-xl border text-[15px] font-medium cursor-pointer flex items-center gap-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#2F6BFF] ${
                          activo ? "border-[#2F6BFF] bg-[#EEF4FF] text-[#1F4FCC]" : "border-[#DCE5F5] text-[#3B475C] hover:border-[#407BFF]"
                        }`}
                      >
                        <input type="radio" name="urgencia" value={u.id} checked={activo} onChange={() => cambiar("urgencia", u.id)} className="accent-[#2F6BFF] w-4 h-4" />
                        {u.label}
                      </label>
                    );
                  })}
                </div>
                <Error>{errores.urgencia}</Error>
              </fieldset>
            </>
          )}

          {/* ── Paso 3 ── */}
          {paso === 3 && (
            <>
              <h2 className="text-lg font-semibold">Elige a quién pedirle precio</h2>
              <p className="mt-1 text-[15px] text-[#556070]">
                Talleres que ofrecen {servicio?.label.toLowerCase()}, empezando por los más cercanos a {nombreLocalidad(f.localidad)}. Puedes elegir hasta {MAX_TALLERES}.
              </p>

              {sugeridos.estado === "cargando" && (
                <ul className="mt-5 grid gap-2" aria-label="Cargando talleres">
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="h-[76px] rounded-xl bg-[#F1F5FC] animate-pulse motion-reduce:animate-none" />
                  ))}
                </ul>
              )}
              {sugeridos.estado === "error" && (
                <p className="mt-5 text-[15px] text-[#B42318]">No pudimos cargar los talleres. Revisa tu conexión y vuelve a intentarlo.</p>
              )}

              {sugeridos.estado === "listo" && (
                <>
                  {actual && !actualOfrece && (
                    <p className="mt-5 flex gap-2 rounded-xl bg-[#FFF8E6] border border-[#F5DFA6] p-3.5 text-sm text-[#6B4E00]">
                      <Info size={18} className="shrink-0 mt-px" aria-hidden="true" />
                      {actual.nombre} no tiene {servicio?.label.toLowerCase()} entre sus servicios publicados. Puedes incluirlo igual si quieres.
                    </p>
                  )}
                  {opciones.length === 0 ? (
                    <p className="mt-5 text-[15px] text-[#556070]">
                      Todavía no tenemos talleres registrados para este servicio. Escríbenos por WhatsApp y te ayudamos a encontrar uno.
                    </p>
                  ) : (
                    <ul className="mt-5 grid gap-2">
                      {opciones.map((t) => {
                        const activo = elegidos.includes(t.id);
                        const lleno = !activo && elegidos.length >= MAX_TALLERES;
                        return (
                          <li key={t.id}>
                            <label
                              className={`flex items-center gap-3 rounded-xl border p-3 sm:p-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#2F6BFF] ${
                                activo ? "border-[#2F6BFF] bg-[#F5F8FF]" : "border-[#E4EAF4]"
                              } ${lleno ? "opacity-55 cursor-not-allowed" : "cursor-pointer hover:border-[#407BFF]"}`}
                            >
                              <input type="checkbox" checked={activo} disabled={lleno} onChange={() => alternar(t.id)} className="accent-[#2F6BFF] w-5 h-5 shrink-0" />
                              {t.fotoperfil ? (
                                <img src={t.fotoperfil} alt="" loading="lazy" className="w-11 h-11 rounded-full object-cover bg-[#EEF4FF] shrink-0" />
                              ) : (
                                <span className="w-11 h-11 rounded-full bg-[#EEF4FF] shrink-0" aria-hidden="true" />
                              )}
                              <span className="flex-1 min-w-0">
                                <span className="block font-semibold text-[15px] leading-snug">{t.nombre}</span>
                                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-[#556070]">
                                  {t.esActual && <span className="text-[#1F4FCC] font-medium">El que estabas viendo</span>}
                                  {t.localidad && (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin size={13} aria-hidden="true" />
                                      {nombreLocalidad(t.localidad)}
                                      {t.km != null && ` (${formatoDistancia(t.km)})`}
                                    </span>
                                  )}
                                  {t.promediocalificacionesmaps ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Star size={13} className="fill-[#F5A524] text-[#F5A524]" aria-hidden="true" />
                                      {Number(t.promediocalificacionesmaps).toFixed(1).replace(".", ",")} en Google
                                    </span>
                                  ) : null}
                                </span>
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <Error>{errores.talleres}</Error>
                </>
              )}

              <div className="mt-8 pt-6 border-t border-[#EEF2F8]">
                <h2 className="text-lg font-semibold">¿A dónde te responden?</h2>
                <div className="mt-4 grid sm:grid-cols-[1fr_1fr] gap-5">
                  <div>
                    <label htmlFor="celular" className={etiqueta}>Celular (WhatsApp)</label>
                    <div className="flex gap-2">
                      <select aria-label="Indicativo" value={f.indicativo} onChange={(e) => cambiar("indicativo", e.target.value)} className={`${campo} w-[92px] px-2`}>
                        <option value="+57">+57</option>
                        <option value="+58">+58</option>
                      </select>
                      <input
                        id="celular"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        value={f.celular}
                        onChange={(e) => cambiar("celular", e.target.value.replace(/[^\d ]/g, "").slice(0, 14))}
                        placeholder="300 123 4567"
                        className={campo}
                      />
                    </div>
                    <Error>{errores.celular}</Error>
                  </div>
                  <div>
                    <label htmlFor="nombre" className={etiqueta}>
                      Tu nombre <span className="font-normal text-[#556070]">(opcional)</span>
                    </label>
                    <input id="nombre" autoComplete="given-name" value={f.nombre} onChange={(e) => cambiar("nombre", e.target.value)} className={campo} maxLength={60} />
                  </div>
                </div>

                <label className="mt-5 flex items-start gap-3 text-[15px] text-[#3B475C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={f.autorizaSeguimiento}
                    onChange={(e) => cambiar("autorizaSeguimiento", e.target.checked)}
                    className="accent-[#2F6BFF] w-5 h-5 mt-0.5 shrink-0"
                  />
                  <span>Autorizo a Quarks a escribirme por WhatsApp para saber si me respondieron y cuánto me cotizaron.</span>
                </label>

                <p className="mt-4 text-sm text-[#556070]">
                  Tu celular y tu solicitud solo se comparten con los talleres que elegiste.{" "}
                  <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-[#2F6BFF]">
                    Política de privacidad
                  </Link>
                </p>
              </div>

              {envio.estado === "error" && (
                <p role="alert" className="mt-5 text-[15px] text-[#B42318]">
                  No pudimos enviar tu solicitud. Vuelve a intentarlo en un momento.
                </p>
              )}
            </>
          )}

          {/* Botones */}
          <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3">
            {paso > 1 && (
              <button
                type="button"
                onClick={() => {
                  setErrores({});
                  setPaso((p) => p - 1);
                }}
                className={`h-12 sm:w-auto px-5 rounded-xl border border-[#DCE5F5] font-semibold inline-flex items-center justify-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
              >
                <ArrowLeft size={18} aria-hidden="true" /> Atrás
              </button>
            )}
            {paso < 3 ? (
              <button type="button" onClick={siguiente} className={`h-12 sm:flex-1 px-6 rounded-xl bg-[#2F6BFF] text-white font-semibold hover:bg-[#1F56D6] ${foco}`}>
                Continuar
              </button>
            ) : (
              <button
                type="button"
                onClick={enviar}
                disabled={envio.estado === "enviando" || sugeridos.estado !== "listo"}
                className={`h-12 sm:flex-1 px-6 rounded-xl bg-[#2F6BFF] text-white font-semibold hover:bg-[#1F56D6] disabled:opacity-60 disabled:cursor-wait ${foco}`}
              >
                {envio.estado === "enviando"
                  ? "Enviando…"
                  : `Pedir precio a ${elegidos.length || ""} ${elegidos.length === 1 ? "taller" : "talleres"}`.replace("  ", " ")}
              </button>
            )}
          </div>
        </div>

        {paso >= 2 && servicio && (
          <p className="mt-4 text-sm text-[#556070]">
            {servicio.label}
            {f.trabajos.length ? `: ${f.trabajos.join(", ")}` : ""}
            {paso === 3 && vehiculoTexto(f) ? `, para ${vehiculoTexto(f)}` : ""}
          </p>
        )}

        <p className="mt-8 text-sm text-[#556070]">
          Pedir precio desde Quarks no tiene costo y no te compromete con ningún taller.
        </p>
      </main>
    </div>
  );
}
