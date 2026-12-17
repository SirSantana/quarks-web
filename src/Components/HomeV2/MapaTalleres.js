// Mapa del home. Se carga solo en el navegador (dynamic import con ssr: false).
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";

const CENTRO_BOGOTA = [4.6533, -74.0836];

const icono = (numero, activo) =>
  L.divIcon({
    className: "",
    html: `<div style="width:${activo ? 34 : 28}px;height:${activo ? 34 : 28}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${
      activo ? "#1F56D6" : "#407BFF"
    };border:2px solid #fff;box-shadow:0 2px 6px rgba(47,107,255,.45);display:grid;place-items:center"><span style="transform:rotate(45deg);color:#fff;font:600 ${
      activo ? 14 : 12
    }px Poppins,system-ui,sans-serif">${numero}</span></div>`,
    iconSize: [activo ? 34 : 28, activo ? 34 : 28],
    iconAnchor: [activo ? 17 : 14, activo ? 34 : 28],
    popupAnchor: [0, activo ? -34 : -28],
  });

function AjustarVista({ puntos, usuario }) {
  const map = useMap();
  const coordsRef = useRef([]);
  coordsRef.current = [...puntos.map((p) => [p.lat, p.lng]), ...(usuario ? [[usuario.lat, usuario.lng]] : [])];

  const ajustar = () => {
    const coords = coordsRef.current;
    const { x, y } = map.getSize();
    if (!x || !y) return; // el mapa está oculto (celular); se ajusta al mostrarse
    if (coords.length === 0) map.setView(CENTRO_BOGOTA, 12);
    else if (coords.length === 1) map.setView(coords[0], 15);
    else map.fitBounds(coords, { padding: [40, 40], maxZoom: 15 });
  };

  // Reajustar cuando cambian los resultados o la ubicación
  const clave = puntos.map((p) => p.id).join(",") + (usuario ? `|${usuario.lat},${usuario.lng}` : "");
  useEffect(() => {
    map.invalidateSize();
    ajustar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  // Reajustar cuando el mapa cambia de tamaño o pasa de oculto a visible
  useEffect(() => {
    let anterior = { w: 0, h: 0 };
    const ro = new ResizeObserver(([entrada]) => {
      const { width, height } = entrada.contentRect;
      map.invalidateSize();
      if ((anterior.w === 0 || anterior.h === 0) && width > 0 && height > 0) ajustar();
      anterior = { w: width, h: height };
    });
    ro.observe(map.getContainer());
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  return null;
}

export default function MapaTalleres({ talleres, destacadoId, onSeleccionar, usuario }) {
  const puntos = useMemo(
    () => talleres.map((t, i) => ({ ...t, numero: i + 1 })).filter((t) => t.lat && t.lng),
    [talleres]
  );

  return (
    <MapContainer center={CENTRO_BOGOTA} zoom={12} scrollWheelZoom={false} className="w-full h-full" style={{ background: "#EEF4FF" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <AjustarVista puntos={puntos} usuario={usuario} />
      {usuario && (
        <CircleMarker center={[usuario.lat, usuario.lng]} radius={8} pathOptions={{ color: "#fff", weight: 3, fillColor: "#22C55E", fillOpacity: 1 }}>
          <Popup>Tu ubicación</Popup>
        </CircleMarker>
      )}
      {puntos.map((t) => (
        <Marker
          key={t.id}
          position={[t.lat, t.lng]}
          icon={icono(t.numero, t.id === destacadoId)}
          zIndexOffset={t.id === destacadoId ? 1000 : 0}
          eventHandlers={{ click: () => onSeleccionar?.(t.id) }}
          title={t.nombre}
        >
          <Popup>
            <div style={{ fontFamily: "Poppins, system-ui, sans-serif", minWidth: 180 }}>
              <strong style={{ display: "block", fontSize: 14, color: "#0F1B33", marginBottom: 2 }}>{t.nombre}</strong>
              <span style={{ display: "block", fontSize: 12, color: "#556070", marginBottom: 8 }}>{t.direccion}</span>
              <Link href={`/${t.userName}`} style={{ fontSize: 13, fontWeight: 600, color: "#2F6BFF" }}>
                Ver taller
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
