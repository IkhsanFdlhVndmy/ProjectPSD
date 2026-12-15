import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet'
import { WARNA, fmt } from '../util.js'

export default function ClusterMap({ provinsi, selected, onSelect }) {
  return (
    <div className="map-wrap">
      <MapContainer
        bounds={[[-11.2, 94.5], [6.2, 141.2]]}
        zoomSnap={0.25}
        minZoom={3.5}
        maxZoom={9}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {[...provinsi]
          .sort((a, b) => a.IKI - b.IKI)
          .map((p) => {
            const aktif = selected === p.nama
            return (
              <CircleMarker
                key={p.nama}
                center={[p.lat, p.lon]}
                radius={6 + p.IKI / 7}
                pathOptions={{
                  color: aktif ? '#0f172a' : '#ffffff',
                  weight: aktif ? 3 : 2,
                  fillColor: WARNA[p.cluster],
                  fillOpacity: 0.92,
                }}
                eventHandlers={{ click: () => onSelect(p.nama) }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  <div className="map-tip">
                    <strong>{p.nama}</strong>
                    <span>{p.cluster}</span>
                    <span>Peringkat {p.peringkat} dari 38, skor {fmt(p.IKI)}</span>
                    <span>Perlu dibenahi: {p.fokus.toLowerCase()}</span>
                  </div>
                </Tooltip>
              </CircleMarker>
            )
          })}
      </MapContainer>
    </div>
  )
}
