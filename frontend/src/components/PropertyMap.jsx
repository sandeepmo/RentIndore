import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { Icon } from "./Icons";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

/**
 * Leaflet + OpenStreetMap map for a listing.
 *
 * Exact pins are only drawn when an admin has verified the coordinates.
 * Otherwise the listing shows a clearly labelled approximate locality marker,
 * and listings whose locality has not been geocoded show no marker at all.
 */
export default function PropertyMap({ lat, lng, locality, area, exact = false }) {
  const canvas = useRef(null);

  useEffect(() => {
    if (!canvas.current || lat == null || lng == null) return undefined;

    const map = L.map(canvas.current, {
      center: [lat, lng],
      zoom: exact ? 16 : 14,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    if (exact) {
      L.circleMarker([lat, lng], {
        radius: 9,
        color: "#142B4A",
        weight: 3,
        fillColor: "#16B8A6",
        fillOpacity: 1,
      })
        .addTo(map)
        .bindPopup(`<strong>${escapeHtml(locality)}</strong><br/>Exact location verified by RentIndore`);
    } else {
      L.circle([lat, lng], {
        radius: 700,
        color: "#16B8A6",
        weight: 2,
        dashArray: "6 6",
        fillColor: "#16B8A6",
        fillOpacity: 0.12,
      })
        .addTo(map)
        .bindPopup(
          `<strong>${escapeHtml(locality)}</strong><br/>Approximate ${escapeHtml(area || "locality")} marker — exact address not verified`
        );
      L.circleMarker([lat, lng], {
        radius: 5,
        color: "#0F8F80",
        weight: 2,
        fillColor: "#ffffff",
        fillOpacity: 1,
      }).addTo(map);
    }

    return () => map.remove();
  }, [lat, lng, locality, area, exact]);

  if (lat == null || lng == null) {
    return (
      <div className="map-missing">
        <span className="map-missing__icon">
          <Icon name="map" size={22} />
        </span>
        <div>
          <strong>Map not available yet</strong>
          <p>
            {locality} hasn’t been geocoded, so we won’t guess a location. Ask the owner for the exact
            address before you visit.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="map-block">
      <div
        className="map-block__canvas"
        ref={canvas}
        role="img"
        aria-label={`Map of ${locality}, Indore`}
      />
      <div className="map-block__foot">
        <span className={exact ? "map-tag map-tag--exact" : "map-tag"}>
          <Icon name={exact ? "shield-check" : "info"} size={13} />
          {exact
            ? "Exact location — verified by RentIndore"
            : `Approximate ${area || locality} marker — exact address not verified`}
        </span>
        <a
          className="link-btn"
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${exact ? 17 : 15}/${lat}/${lng}`}
          target="_blank"
          rel="noreferrer"
        >
          Open in OpenStreetMap <Icon name="arrow-right" size={13} />
        </a>
      </div>
    </div>
  );
}
