// Mapa de estaciones con su precio. Se carga solo en el navegador (Leaflet necesita window).
import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, CircleMarker, ZoomControl, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";

const BOGOTA = [4.65, -74.09];

const pesos = (n) => "$" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// En celular el mapa empieza oculto (se ve la lista): sin tamaño no se puede mover ni encuadrar.
// Lo que se pida mientras tanto se hace cuando el mapa aparece.
const tieneTamano = (map) => {
  const t = map.getSize();
  return t.x > 0 && t.y > 0;
};
const cuandoVisible = (map, fn) => (tieneTamano(map) ? fn() : map.once("qk-visible", fn));

function Visibilidad({ visible }) {
  const map = useMap();
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      map.invalidateSize();
      if (tieneTamano(map)) map.fire("qk-visible");
    }, 60);
    return () => clearTimeout(t);
  }, [visible, map]);
  return null;
}

function icono(estacion, activo) {
  return L.divIcon({
    className: "qk-pin-caja",
    html: `<span class="qk-pin qk-${estacion.nivel}${activo ? " qk-activo" : ""}">${pesos(estacion.precio)}</span>`,
    iconSize: [72, 30],
    iconAnchor: [36, 30],
  });
}

function Estaciones({ estaciones, seleccionada, onSeleccionar }) {
  const map = useMap();
  const grupoRef = useRef(null);
  const marcadoresRef = useRef(new Map());
  const anteriorRef = useRef(null);
  const encuadradoRef = useRef(false);
  const alSeleccionar = useRef(onSeleccionar);
  alSeleccionar.current = onSeleccionar;

  // Marcadores (se rehacen al cambiar de combustible, porque cambian precio y color)
  useEffect(() => {
    const grupo = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 42,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: (c) => L.divIcon({ html: `<span>${c.getChildCount()}</span>`, className: "qk-grupo", iconSize: [40, 40] }),
    });
    const marcadores = new Map();
    estaciones.forEach((e) => {
      const m = L.marker([e.lat, e.lng], { icon: icono(e, e.id === seleccionada), title: e.nombre, alt: `${e.nombre}: ${pesos(e.precio)}` });
      m.on("click", () => alSeleccionar.current(e.id, "mapa"));
      marcadores.set(e.id, { marcador: m, estacion: e });
      grupo.addLayer(m);
    });
    map.addLayer(grupo);
    grupoRef.current = grupo;
    marcadoresRef.current = marcadores;
    anteriorRef.current = seleccionada;

    // Encuadra todas las estaciones solo la primera vez
    if (!encuadradoRef.current && estaciones.length) {
      encuadradoRef.current = true;
      const limites = L.latLngBounds(estaciones.map((e) => [e.lat, e.lng]));
      cuandoVisible(map, () => map.fitBounds(limites, { padding: [36, 36], maxZoom: 14 }));
    }
    return () => {
      map.removeLayer(grupo);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estaciones, map]);

  // Resalta la estación elegida y la acerca
  useEffect(() => {
    const previa = marcadoresRef.current.get(anteriorRef.current);
    if (previa) previa.marcador.setIcon(icono(previa.estacion, false)).setZIndexOffset(0);
    anteriorRef.current = seleccionada;
    const actual = marcadoresRef.current.get(seleccionada);
    if (!actual || !grupoRef.current) return;
    actual.marcador.setIcon(icono(actual.estacion, true)).setZIndexOffset(1000);
    const grupo = grupoRef.current;
    cuandoVisible(map, () =>
      grupo.zoomToShowLayer(actual.marcador, () => {
        map.panTo(actual.marcador.getLatLng(), { animate: true });
      })
    );
  }, [seleccionada, map]);

  return null;
}

function Ubicacion({ punto }) {
  const map = useMap();
  useEffect(() => {
    if (punto) cuandoVisible(map, () => map.flyTo(punto, Math.max(map.getZoom(), 14), { duration: 0.8 }));
  }, [punto, map]);
  if (!punto) return null;
  return (
    <>
      <CircleMarker center={punto} radius={16} pathOptions={{ color: "#2F6BFF", weight: 0, fillOpacity: 0.15 }} />
      <CircleMarker center={punto} radius={7} pathOptions={{ color: "#fff", weight: 3, fillColor: "#2F6BFF", fillOpacity: 1 }} />
    </>
  );
}

export default function MapaGasolineras({ estaciones, seleccionada, onSeleccionar, ubicacion, visible = true }) {
  const centro = estaciones[0] ? [estaciones[0].lat, estaciones[0].lng] : BOGOTA;
  return (
    <>
      <MapContainer center={centro} zoom={12} zoomControl={false} scrollWheelZoom className="w-full h-full" style={{ background: "#EEF2F7" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <ZoomControl position="topright" />
        <Visibilidad visible={visible} />
        <Estaciones estaciones={estaciones} seleccionada={seleccionada} onSeleccionar={onSeleccionar} />
        <Ubicacion punto={ubicacion} />
      </MapContainer>
      <style jsx global>{`
        .qk-pin-caja {
          background: none;
          border: 0;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }
        .qk-pin {
          position: relative;
          display: inline-block;
          padding: 4px 8px;
          border-radius: 999px;
          font: 600 12px/1.2 Poppins, system-ui, sans-serif;
          white-space: nowrap;
          border: 1.5px solid #fff;
          box-shadow: 0 2px 6px rgba(15, 27, 51, 0.22);
          transition: transform 0.15s ease;
          cursor: pointer;
        }
        .qk-pin::after {
          content: "";
          position: absolute;
          left: 50%;
          bottom: -6px;
          transform: translateX(-50%);
          border: 5px solid transparent;
          border-top-color: inherit;
          border-bottom: 0;
        }
        .qk-bajo { background: #12805c; color: #fff; border-top-color: #12805c; }
        .qk-medio { background: #fff; color: #0f1b33; border-color: #d5deee; }
        .qk-alto { background: #c4320a; color: #fff; }
        .qk-bajo::after { border-top-color: #12805c; }
        .qk-medio::after { border-top-color: #fff; }
        .qk-alto::after { border-top-color: #c4320a; }
        .qk-activo { background: #2f6bff; color: #fff; border-color: #fff; transform: scale(1.15); z-index: 1000; }
        .qk-activo::after { border-top-color: #2f6bff; }
        .qk-pin:hover { transform: scale(1.08); }
        .qk-activo:hover { transform: scale(1.15); }
        .qk-grupo {
          background: none;
        }
        .qk-grupo span {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border-radius: 999px;
          background: #0f1b33;
          color: #fff;
          font: 600 13px Poppins, system-ui, sans-serif;
          border: 3px solid rgba(255, 255, 255, 0.9);
          box-shadow: 0 2px 8px rgba(15, 27, 51, 0.25);
        }
        .leaflet-container {
          font-family: Poppins, system-ui, sans-serif;
        }
        @media (prefers-reduced-motion: reduce) {
          .qk-pin { transition: none; }
        }
      `}</style>
    </>
  );
}
