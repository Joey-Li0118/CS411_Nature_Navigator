import React from "react";
import { GoogleMap, Marker, useJsApiLoader } from "@react-google-maps/api";

// MapView accepts props to control sizing/zoom/center and an array of {lat,lng,title}
function MapView({
  locations = [],
  width = "300px",
  height = "500px",
  zoom = 12,
  center: centerProp = null,
}) {
  const { isLoaded } = useJsApiLoader({
    // prefer an env var, fall back to the hardcoded key if present
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "AIzaSyDisJ83ir7D1OeBHF-_BEiIp3ngvVWu6Mk",
  });

  if (!isLoaded)
    return (
      <div style={{ border: "2px dashed red", padding: "20px", width, height }}>
        Loading Map...
      </div>
    );

  // compute center: prop > first location > fallback
  const center =
    centerProp ||
    (locations && locations.length > 0
      ? { lat: Number(locations[0].lat), lng: Number(locations[0].lng) }
      : { lat: 40.11003661776554, lng: -88.22718630141675 });

  return (
    <div style={{ border: "2px dashed red", width, height }}>
      <GoogleMap mapContainerStyle={{ width: "100%", height: "100%" }} center={center} zoom={zoom}>
        {locations &&
          locations.map((loc, idx) => {
            const lat = Number(loc.lat);
            const lng = Number(loc.lng);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
            return <Marker key={idx} position={{ lat, lng }} title={loc.title || "Location"} />;
          })}
      </GoogleMap>
    </div>
  );
}

export default MapView;