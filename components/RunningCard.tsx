"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";

type LatLng = [number, number];

// Ruta de ejemplo (cámbiala por tu data real)
const DEFAULT_ROUTE: LatLng[] = [
  [40.741, -73.989],
  [40.7416, -73.9877],
  [40.7422, -73.9863],
  [40.7424, -73.9852],
  [40.7417, -73.9843],
  [40.7412, -73.9838],
  [40.7405, -73.9845],
  [40.7398, -73.9857],
  [40.7394, -73.9869],
  [40.7392, -73.9881],
];

// Mapa con import dinámico (evita SSR) y sin borrar _getIconUrl
const LeafletMap = dynamic(async () => {
  const L = await import("leaflet");
  const { MapContainer, TileLayer, Polyline, Marker } = await import("react-leaflet");

  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });

  return function InnerMap({ route }: { route: LatLng[] }) {
    const center = route[Math.floor(route.length / 2)];
    return (
      <MapContainer center={center as any} zoom={16} scrollWheelZoom={false} className="h-72 w-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        <Polyline positions={route as any} pathOptions={{ weight: 5 }} />
        <Marker position={route[0] as any} />
        <Marker position={route[route.length - 1] as any} />
      </MapContainer>
    );
  };
}, { ssr: false });

// Utilidades de distancia (Haversine)
const toRad = (x: number) => (x * Math.PI) / 180;
const distKm = (a: LatLng, b: LatLng) => {
  const R = 6371, dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
};
const polylineKm = (r: LatLng[]) => r.slice(1).reduce((acc, p, i) => acc + distKm(r[i], p), 0);

export default function RunningCard({ route = DEFAULT_ROUTE }: { route?: LatLng[] }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const km = useMemo(() => polylineKm(route), [route]);
  const goalMeters = 3000;
  const progress = Math.min((km * 1000) / goalMeters, 1);

  return (
    <div className="min-h-screen grid place-items-center bg-amber-50">
      <div className="w-[360px] rounded-[28px] shadow-xl bg-white p-4">
        {/* Header minimal */}
        <div className="flex items-center justify-between mb-3">
          <button className="size-9 grid place-items-center rounded-full bg-gray-100">←</button>
          <span className="text-sm text-gray-500">Hoy</span>
          <button className="size-9 grid place-items-center rounded-full bg-gray-100">⋮</button>
        </div>

        {/* Mapa + etiqueta */}
        <div className="relative overflow-hidden rounded-2xl">
          {mounted ? <LeafletMap route={route} /> : <div className="h-72 w-full bg-gray-100" />}
          <div className="absolute left-4 bottom-4 px-3 py-1.5 rounded-full bg-amber-400 text-gray-900 font-semibold text-sm shadow">
            {km.toFixed(2)} km
          </div>
        </div>

        {/* Bloque objetivo */}
        <div className="mt-4 bg-gray-900 rounded-2xl text-white p-4 flex items-center gap-4">
          <div className="size-10 grid place-items-center rounded-xl bg-white/10">👟</div>
          <div className="flex-1">
            <div className="text-sm font-medium">Running</div>
            <div className="text-[12px] text-white/70">{goalMeters} metros por día</div>
            <div className="mt-2 h-1.5 rounded-full bg-white/15">
              <div className="h-1.5 rounded-full bg-amber-400" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </div>

        {/* Stats del día */}
        <div className="mt-5 rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="text-gray-900 font-semibold mb-3">Hoy</div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <Stat label="Kilómetros" value={km.toFixed(2)} />
            <Stat label="Minutos" value="15" />
            <Stat label="Calorías" value="75" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 p-3">
      <div className="text-xs text-gray-500">{value}</div>
      <div className="text-sm font-medium">{label}</div>
    </div>
  );
}
