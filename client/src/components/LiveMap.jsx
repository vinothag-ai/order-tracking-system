import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';

// Custom marker icons
const createIcon = (emoji, color) => {
  return L.divIcon({
    html: `
      <div style="
        background: linear-gradient(135deg, ${color} 0%, ${adjustColor(color, -20)} 100%);
        width: 40px;
        height: 40px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        border: 3px solid white;
      ">
        <span style="transform: rotate(45deg); font-size: 18px;">${emoji}</span>
      </div>
    `,
    className: 'custom-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40],
  });
};

function adjustColor(color, amount) {
  const hex = color.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(hex.substr(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(hex.substr(2, 2), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(hex.substr(4, 2), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

const packageIcon = createIcon('📦', '#0ea5e9');
const destinationIcon = createIcon('🏠', '#10b981');
const truckIcon = createIcon('🚚', '#f59e0b');

function MapUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom || 13, { duration: 1 });
    }
  }, [center, zoom, map]);
  return null;
}

function LiveMap({ currentLocation, destination, status }) {
  const mapRef = useRef(null);

  if (!currentLocation || !destination) {
    return (
      <div className="h-[400px] bg-gray-100 rounded-2xl flex items-center justify-center">
        <p className="text-gray-500">Location data not available</p>
      </div>
    );
  }

  const center = [
    (currentLocation.lat + destination.lat) / 2,
    (currentLocation.lng + destination.lng) / 2,
  ];

  const routeCoordinates = [
    [currentLocation.lat, currentLocation.lng],
    [destination.lat, destination.lng],
  ];

  const currentIcon =
    status === 'DELIVERED'
      ? destinationIcon
      : status === 'OUT_FOR_DELIVERY'
      ? truckIcon
      : packageIcon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative rounded-2xl overflow-hidden shadow-xl"
    >
      <MapContainer
        ref={mapRef}
        center={center}
        zoom={12}
        style={{ height: '400px', width: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          attribution='&copy; OpenStreetMap contributors'
        />

        <MapUpdater center={center} zoom={12} />

        {/* Route Line */}
        <Polyline
          positions={routeCoordinates}
          pathOptions={{
            color: '#0ea5e9',
            weight: 4,
            opacity: 0.8,
            dashArray: '10, 10',
          }}
        />

        {/* Current Location Marker */}
        <Marker position={[currentLocation.lat, currentLocation.lng]} icon={currentIcon}>
          <Popup>
            <div className="text-center p-2">
              <p className="font-semibold text-gray-900">Current Location</p>
              <p className="text-sm text-gray-600">{currentLocation.address}</p>
            </div>
          </Popup>
        </Marker>

        {/* Destination Marker */}
        {status !== 'DELIVERED' && (
          <Marker position={[destination.lat, destination.lng]} icon={destinationIcon}>
            <Popup>
              <div className="text-center p-2">
                <p className="font-semibold text-gray-900">Delivery Address</p>
                <p className="text-sm text-gray-600">{destination.address}</p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* Map Legend */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur rounded-xl p-3 shadow-lg">
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-primary-500" />
            <span className="text-gray-600">Package</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-gray-600">Destination</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default LiveMap;
