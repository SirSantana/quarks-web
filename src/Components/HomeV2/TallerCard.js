import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@apollo/client";
import { GET_CALIFICACION_OPINIONES } from "@/graphql/queries";
import { MapPin, Star, Clock, CalendarClock } from "lucide-react";
import {
  estadoHorario,
  formatoDistancia,
  limpiarServicio,
  enlaceWhatsapp,
  nombreLocalidad,
  normalizar,
} from "./utilsTaller";

function IconoWhatsapp(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.2 8.2 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.8.4 3.6 3.6 0 0 0-1.1 2.6 6.2 6.2 0 0 0 1.3 3.3 14.2 14.2 0 0 0 5.4 4.8c2 .9 2.8.9 3.8.8a3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.3zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 1 1 8.3 4.6zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7a11.8 11.8 0 0 0 5.7 1.5A11.8 11.8 0 0 0 20.4 3.6z" />
    </svg>
  );
}

const ESTILO_ESTADO = {
  abierto: "text-[#12805C] bg-[#E7F6EF]",
  cerrado: "text-[#556070] bg-[#F1F5FC]",
  cita: "text-[#8A5A00] bg-[#FFF4D6]",
};

export default function TallerCard({ taller, numero, ahora, distancia, servicioActivo, destacado, onHover }) {
  const { data } = useQuery(GET_CALIFICACION_OPINIONES, { variables: { id: taller?.id } });
  const [fotoFallo, setFotoFallo] = useState(false);
  const fotoRef = useRef(null);
  // Si la foto falló antes de que React cargara, onError no se dispara: se revisa al montar
  useEffect(() => {
    const img = fotoRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFotoFallo(true);
  }, []);
  const conFoto = Boolean(taller.fotoperfil) && !fotoFallo;
  // Calificación de Quarks; si aún no tiene, la de Google Maps (cuando la página la envía)
  const rating = Number(data?.getCalificacionOpiniones) || Number(taller?.promediocalificacionesmaps) || 0;
  const { estado, texto } = estadoHorario(taller.horario, ahora);

  // Primero los servicios que coinciden con la búsqueda, luego el resto
  const servicios = [...new Set((taller.categorias || []).map(limpiarServicio))];
  const claves = servicioActivo?.claves || [];
  servicios.sort((a, b) => {
    const ca = claves.some((k) => normalizar(a).includes(k)) ? 0 : 1;
    const cb = claves.some((k) => normalizar(b).includes(k)) ? 0 : 1;
    return ca - cb;
  });
  const visibles = servicios.slice(0, 3);
  const extra = servicios.length - visibles.length;

  return (
    <article
      // Resalta el pin en el mapa solo con mouse (en celular un toque no debe dejar la tarjeta marcada)
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover?.(taller.id)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHover?.(null)}
      className={`relative h-full flex flex-row sm:flex-col bg-white rounded-2xl border transition-[border-color,box-shadow] duration-150 overflow-hidden ${
        destacado ? "border-[#2F6BFF] shadow-[0_0_0_3px_rgba(64,123,255,0.18)]" : "border-[#E4EAF4]"
      }`}
    >
      {/* Foto */}
      <Link
        href={`/${taller.userName}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative w-28 sm:w-full shrink-0 aspect-square sm:aspect-[16/9] bg-[#EEF4FF] overflow-hidden"
      >
        <img
          ref={fotoRef}
          src={conFoto ? taller.fotoperfil : "/taller-ilustration.webp"}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFotoFallo(true)}
          className={`w-full h-full ${conFoto ? "object-cover" : "object-contain p-4"}`}
        />
        <span className="absolute top-2 left-2 min-w-6 h-6 px-1.5 rounded-full bg-white text-[#0F1B33] text-xs font-semibold grid place-items-center shadow-sm">
          {numero}
        </span>
      </Link>

      {/* Información */}
      <div className="flex flex-col flex-1 min-w-0 p-3 sm:p-4 gap-2">
        <div>
          <h3 className="text-[15px] leading-snug font-semibold text-[#0F1B33] line-clamp-2">
            <Link href={`/${taller.userName}`} className="hover:text-[#2F6BFF] focus-visible:outline-none focus-visible:underline">
              {taller.nombre}
            </Link>
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#556070]">
            {rating > 0 ? (
              <span className="inline-flex items-center gap-1 text-[#0F1B33] font-medium">
                <Star size={14} className="fill-[#F2B705] text-[#F2B705]" aria-hidden="true" />
                {rating.toFixed(1).replace(".", ",")}
                <span className="sr-only">de 5 estrellas</span>
              </span>
            ) : (
              <span>Sin calificaciones</span>
            )}
            {(taller.localidad || distancia != null) && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={13} aria-hidden="true" />
                {[nombreLocalidad(taller.localidad), formatoDistancia(distancia)].filter(Boolean).join(", ")}
              </span>
            )}
          </div>
        </div>

        {estado && (
          <span className={`self-start inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2.5 py-1 ${ESTILO_ESTADO[estado]}`}>
            {estado === "cita" ? <CalendarClock size={13} aria-hidden="true" /> : <Clock size={13} aria-hidden="true" />}
            {texto}
          </span>
        )}

        <p className="text-[13px] text-[#556070] line-clamp-1 hidden sm:block">{taller.direccion}</p>

        {visibles.length > 0 && (
          <ul className="hidden sm:flex flex-wrap gap-1.5" aria-label="Servicios">
            {visibles.map((s) => (
              <li key={s} className="text-xs text-[#3B475C] bg-[#F1F5FC] rounded-md px-2 py-0.5">
                {s}
              </li>
            ))}
            {extra > 0 && <li className="text-xs text-[#556070] px-1 py-0.5">y {extra} más</li>}
          </ul>
        )}

        <div className="mt-auto pt-1 grid grid-cols-2 gap-2">
          <Link
            href={`/${taller.userName}`}
            className="h-10 rounded-xl border border-[#DCE5F5] text-[#0F1B33] text-sm font-medium grid place-items-center hover:border-[#407BFF] hover:text-[#2F6BFF] hover:bg-[#F5F8FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
          >
            Ver taller
          </Link>
          <a
            href={enlaceWhatsapp(taller, servicioActivo?.label)}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 rounded-xl bg-[#2F6BFF] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#1F56D6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
          >
            <IconoWhatsapp />
            Escribir
          </a>
        </div>
      </div>
    </article>
  );
}
