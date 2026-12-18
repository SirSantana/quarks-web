// Piezas visuales de repuestos que comparten la lista y la página de cada repuesto
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Cog, Truck, CreditCard, ShieldCheck, MessageCircle } from "lucide-react";
import { pesos, CONDICIONES } from "./repuestosUtils";

export const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";

// Foto del repuesto. Si no hay o no carga, se muestra un ícono con la categoría.
export function ImagenRepuesto({ src, alt, categoria, className = "", grande = false, prioridad = false }) {
  const [fallo, setFallo] = useState(!src);
  const ref = useRef(null);

  useEffect(() => {
    setFallo(!src);
    const img = ref.current;
    // La imagen pudo fallar antes de que React escuchara el error (página generada en el servidor)
    if (img && img.complete && img.naturalWidth === 0) setFallo(true);
  }, [src]);

  return (
    <div className={`relative overflow-hidden bg-[#F2F6FD] ${className}`}>
      {!fallo ? (
        <img
          ref={ref}
          src={src}
          alt={alt}
          width={grande ? 640 : 320}
          height={grande ? 640 : 320}
          loading={prioridad ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFallo(true)}
          className="absolute inset-0 w-full h-full object-contain p-[8%] mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#9FB6E8]" role="img" aria-label={alt}>
          <Cog size={grande ? 64 : 36} strokeWidth={1.25} aria-hidden="true" />
          {categoria && <span className={`px-3 text-center text-[#7C93C7] ${grande ? "text-sm" : "text-xs"}`}>{categoria}</span>}
        </div>
      )}
    </div>
  );
}

export function Precio({ precio, precioAntes, descuento, grande = false }) {
  if (!precio) return <span className={`font-semibold text-[#2F6BFF] ${grande ? "text-xl" : "text-[15px]"}`}>Consultar precio</span>;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={`font-semibold text-[#0F1B33] tabular-nums ${grande ? "text-[34px] leading-none tracking-tight" : "text-[17px]"}`}>{pesos(precio)}</span>
      {precioAntes && (
        <span className={`text-[#8A94A6] line-through tabular-nums ${grande ? "text-lg" : "text-[13px]"}`}>
          <span className="sr-only">Antes </span>
          {pesos(precioAntes)}
        </span>
      )}
      {descuento > 0 && grande && <span className="text-sm font-semibold text-[#0E8A4F]">{descuento}% de descuento</span>}
    </span>
  );
}

// Un repuesto en la lista: sin bordes, la foto sobre un fondo azul muy claro
export function TileRepuesto({ r, catLabel, prioridad = false }) {
  const compat = [r.marca, r.modelos?.slice(0, 3).join(", ")].filter(Boolean).join(" · ");
  return (
    <Link href={`/repuesto/${r.slug}`} className={`group block rounded-2xl ${foco}`}>
      <div className="relative">
        <ImagenRepuesto src={r.imagen} alt={r.nombre} categoria={catLabel} prioridad={prioridad} className="aspect-square rounded-2xl group-hover:bg-[#E8EFFD] transition-colors" />
        {r.descuento > 0 && r.precio && (
          <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-[#0E8A4F]">-{r.descuento}%</span>
        )}
      </div>
      <div className="pt-3 px-0.5">
        <p className="text-[13px] text-[#2F6BFF]">{catLabel}</p>
        <h3 className="mt-0.5 text-[15px] leading-snug font-medium text-[#0F1B33] line-clamp-2 group-hover:text-[#1F56D6]">{r.nombre}</h3>
        {compat && <p className="mt-1 text-[13px] text-[#556070] truncate">{compat}</p>}
        <div className="mt-2">
          <Precio precio={r.precio} precioAntes={r.precioAntes} />
        </div>
      </div>
    </Link>
  );
}

// Envío, pagos y garantía (información real de la venta)
export function Condiciones({ columnas = false, clara = false }) {
  const items = [
    [Truck, CONDICIONES.envio],
    [CreditCard, CONDICIONES.pagos],
    [ShieldCheck, CONDICIONES.garantia],
    [MessageCircle, "Asesoría por WhatsApp para elegir la referencia"],
  ];
  return (
    <ul className={columnas ? "grid sm:grid-cols-2 gap-x-6 gap-y-3" : "flex flex-wrap gap-x-7 gap-y-2.5"}>
      {items.map(([Icono, texto]) => (
        <li key={texto} className={`flex items-center gap-2.5 text-[14px] ${clara ? "text-[#3B475C]" : "text-[#3B475C]"}`}>
          <Icono size={18} className="shrink-0 text-[#2F6BFF]" aria-hidden="true" />
          {texto}
        </li>
      ))}
    </ul>
  );
}

export const PREGUNTAS_REPUESTOS = [
  {
    p: "¿Cuánto tarda el envío?",
    r: "Enviamos a toda Colombia y el pedido llega en 48 horas.",
  },
  {
    p: "¿Qué medios de pago aceptan?",
    r: "Aceptamos todos los medios de pago. Al confirmar tu pedido por WhatsApp te indicamos cómo pagar con el que prefieras.",
  },
  {
    p: "¿Los repuestos tienen garantía?",
    r: "Sí. Todos los repuestos tienen garantía por defectos de fábrica.",
  },
  {
    p: "¿Cómo sé si el repuesto le sirve a mi carro?",
    r: "Compara la referencia que aparece en la ficha con la de la pieza que vas a cambiar. Si tienes dudas, escríbenos por WhatsApp con la marca, el modelo, el año y el número VIN de tu carro y te confirmamos antes de comprar.",
  },
];
