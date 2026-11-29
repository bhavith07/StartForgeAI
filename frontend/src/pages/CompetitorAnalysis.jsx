import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { jsPDF } from "jspdf";
import {
  MapPin,
  Search,
  ExternalLink,
  Globe2,
  Phone,
  Clock3,
  Store,
  AlertCircle,
  LoaderCircle,
  MapPinned,
  History,
  RefreshCw,
  Ruler,
  Layers3,
  ListFilter,
  ArrowDownUp,
  Crosshair,
  BarChart3,
  Sparkles,
  FileDown,
  Star,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const RADII = [500, 1000, 2000, 3000, 5000, 10000];
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
let googleMapsScriptPromise;

function loadGoogleMapsScript(apiKey) {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  if (googleMapsScriptPromise) return googleMapsScriptPromise;

  googleMapsScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      googleMapsScriptPromise = null;
      reject(new Error("Google Maps could not load. Check the Maps JavaScript API key and API access."));
    };
    document.head.appendChild(script);
  });

  return googleMapsScriptPromise;
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status}).`);
    error.status = response.status;
    error.retryAfterSeconds = data.retryAfterSeconds;
    throw error;
  }
  return data;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

function distanceLabel(value) {
  const meters = Number(value);
  if (!Number.isFinite(meters)) return "Distance unavailable";
  return meters < 1000
    ? `${Math.round(meters)} m away`
    : `${(meters / 1000).toFixed(1)} km away`;
}

function validCoordinates(business) {
  return (
    business?.latitude !== null &&
    business?.latitude !== undefined &&
    business?.longitude !== null &&
    business?.longitude !== undefined &&
    Number.isFinite(Number(business.latitude)) &&
    Number.isFinite(Number(business.longitude)) &&
    Number(business.latitude) >= -90 &&
    Number(business.latitude) <= 90 &&
    Number(business.longitude) >= -180 &&
    Number(business.longitude) <= 180
  );
}

function getBusinessKey(business, index = 0) {
  return business.placeId || `${business.name || "business"}-${index}`;
}

function PlacesResultsMap({ location, results, radiusMeters }) {
  const mapElement = useRef(null);
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      setMapError("Add VITE_GOOGLE_MAPS_API_KEY to frontend/.env and enable Maps JavaScript API in Google Cloud to show the map.");
      return undefined;
    }
    if (!location || !mapElement.current) return undefined;

    let cancelled = false;
    let markers = [];
    let searchRadius = null;

    loadGoogleMapsScript(GOOGLE_MAPS_API_KEY)
      .then(async () => {
        const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([
          window.google.maps.importLibrary("maps"),
          window.google.maps.importLibrary("marker"),
        ]);
        if (cancelled || !mapElement.current) return;

        const center = { lat: Number(location.latitude), lng: Number(location.longitude) };
        const map = new Map(mapElement.current, {
          center,
          zoom: 13,
          mapId: "DEMO_MAP_ID",
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
        });
        const bounds = new window.google.maps.LatLngBounds();
        bounds.extend(center);
        const infoWindow = new window.google.maps.InfoWindow();

        const searchMarker = new AdvancedMarkerElement({
          map,
          position: center,
          title: "Search location",
        });
        markers.push(searchMarker);
        searchRadius = new window.google.maps.Circle({
          map,
          center,
          radius: Number(radiusMeters),
          strokeColor: "#0f766e",
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: "#14b8a6",
          fillOpacity: 0.08,
          clickable: false,
        });

        results.filter((business) => Number.isFinite(Number(business.latitude)) && Number.isFinite(Number(business.longitude)))
          .forEach((business) => {
            const position = { lat: Number(business.latitude), lng: Number(business.longitude) };
            bounds.extend(position);
            const marker = new AdvancedMarkerElement({
              map,
              position,
              title: business.name || "Google Places result",
              gmpClickable: true,
            });
            marker.addEventListener("gmp-click", () => {
              const content = document.createElement("div");
              const name = document.createElement("strong");
              name.textContent = business.name || "Business";
              const address = document.createElement("p");
              address.textContent = business.address || "Address not listed";
              content.append(name, address);
              infoWindow.setContent(content);
              infoWindow.open({ map, anchor: marker });
            });
            markers.push(marker);
          });

        map.fitBounds(bounds, 48);
        if (results.length === 0) map.setZoom(13);
        setMapError("");
      })
      .catch((error) => {
        if (!cancelled) setMapError(error.message || "Google Maps could not load.");
      });

    return () => {
      cancelled = true;
      markers.forEach((marker) => { marker.map = null; });
      searchRadius?.setMap(null);
    };
  }, [location, results, radiusMeters]);

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2 text-sm font-bold text-teal-700"><MapPin size={17} /> Google competitor map</div>
        <p className="mt-1 text-xs text-slate-500">Showing the search area and {results.length} Google Places result{results.length === 1 ? "" : "s"}.</p>
      </div>
      {mapError ? (
        <div className="m-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">{mapError}</div>
      ) : (
        <div ref={mapElement} className="h-[420px] w-full sm:h-[500px]" aria-label="Google map showing nearby competitor listings" />
      )}
      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">Google Maps · Search centre and Places results</div>
    </section>
  );
}

function categoryLabel(value) {
  return String(value || "business")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function BusinessCard({ business, index, displayNumber, isSelected, onSelect }) {
  const sourceUrl = business.sourceUrl || null;
  const cardId = `competitor-card-${encodeURIComponent(getBusinessKey(business, index))}`;

  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.(business);
    }
  }

  return (
    <article
      id={cardId}
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      onClick={() => onSelect?.(business)}
      onKeyDown={handleKeyDown}
      className={`cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-teal-500/10 ${
        isSelected ? "border-teal-500 ring-2 ring-teal-500/20 shadow-md" : "border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${isSelected ? "bg-teal-600 text-white" : "bg-teal-50 text-teal-700"}`}
            aria-label={`Result ${displayNumber}`}
            title={`Result ${displayNumber}`}
          >
            <span className="text-base font-extrabold tabular-nums">{displayNumber}</span>
          </span>
          <div className="min-w-0">
            <h3 className="break-words font-bold text-slate-900">
              {business.name || "Unnamed business"}
            </h3>
            <p className="mt-1 text-xs capitalize text-teal-700">
              {categoryLabel(business.category)}
            </p>
            {business.description && (
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-600">
                {business.description}
              </p>
            )}
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Result #{displayNumber}
            </p>
          </div>
        </div>
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
          >
            {business.source || "Source"} <ExternalLink size={13} />
          </a>
        )}
      </div>

      <div className="mt-4 space-y-2 text-sm text-slate-600">
        <p className="flex items-start gap-2">
          <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" />
          <span>{business.address || "Address not listed by source"}</span>
        </p>
        {business.distanceMeters != null && (
          <p className="flex items-center gap-2">
            <Ruler size={15} className="text-slate-400" />
            {distanceLabel(business.distanceMeters)}
          </p>
        )}
        {business.phone && (
          <p className="flex items-center gap-2">
            <Phone size={15} className="text-slate-400" />
            {business.phone}
          </p>
        )}
        {business.website && (
          <p className="flex min-w-0 items-center gap-2">
            <Globe2 size={15} className="shrink-0 text-slate-400" />
            <a
              className="truncate text-teal-700 hover:underline"
              href={business.website}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
            >
              {business.website}
            </a>
          </p>
        )}
        {business.openingHours && (
          <p className="flex items-start gap-2">
            <Clock3 size={15} className="mt-0.5 text-slate-400" />
            <span>{business.openingHours}</span>
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">Google Places listing</span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
          <Crosshair size={13} /> {isSelected ? "Selected" : "Select to compare"}
        </span>
      </div>
    </article>
  );
}

function pdfSafeText(value, fallback = "Not listed") {
  const raw = value == null || value === "" ? fallback : String(value);
  return raw
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function addPdfPageHeader(doc, title) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 0, pageWidth, 17, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("STARTFORGE AI  |  COMPETITOR RESEARCH", 12, 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(pdfSafeText(title), 12, 12.5);
  return 24;
}

function addPdfFooter(doc, attributionUrl) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.line(12, pageHeight - 11, pageWidth - 12, pageHeight - 11);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text("OpenStreetMap data - coverage varies; this is not a complete business census.", 12, pageHeight - 6);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - 12, pageHeight - 6, { align: "right" });
    // Keep the attribution URL in the document as plain text for portability.
    if (attributionUrl) {
      doc.setTextColor(13, 116, 144);
      doc.text("openstreetmap.org/copyright", pageWidth - 58, pageHeight - 6, { align: "right" });
    }
  }
}

function addPdfSectionTitle(doc, title, x, y, maxWidth) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 118, 110);
  const lines = doc.splitTextToSize(pdfSafeText(title), maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * 5 + 2;
}

function addPdfParagraph(doc, value, x, y, width, options = {}) {
  const fontSize = options.fontSize || 8.5;
  const lineHeight = options.lineHeight || 4.2;
  const text = pdfSafeText(value, "");
  if (!text) return y;
  doc.setFont("helvetica", options.bold ? "bold" : "normal");
  doc.setFontSize(fontSize);
  doc.setTextColor(...(options.color || [51, 65, 85]));
  const lines = doc.splitTextToSize(text, width);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight + (options.after == null ? 2 : options.after);
}

function addPdfBulletSection(doc, title, items, startY, options = {}) {
  if (!Array.isArray(items) || items.length === 0) return startY;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const left = 14;
  const contentWidth = pageWidth - 28;
  const lineHeight = options.lineHeight || 4;
  const itemGap = options.itemGap ?? 2;
  let y = startY;
  const titleLines = doc.splitTextToSize(pdfSafeText(title), contentWidth);
  const firstItemLines = doc.splitTextToSize(pdfSafeText(items[0]), contentWidth - 8);
  const titleHeight = titleLines.length * 5 + 2;
  const firstItemHeight = Math.max(4.5, firstItemLines.length * lineHeight + itemGap);
  if (y + titleHeight + firstItemHeight > pageHeight - 17) {
    doc.addPage();
    y = addPdfPageHeader(doc, "AI competitor insights");
  }
  y = addPdfSectionTitle(doc, title, left, y, contentWidth);
  for (const item of items) {
    const lines = doc.splitTextToSize(pdfSafeText(item), contentWidth - 8);
    const rowHeight = Math.max(4.5, lines.length * lineHeight + itemGap);
    if (y + rowHeight > pageHeight - 17) {
      doc.addPage();
      y = addPdfPageHeader(doc, "AI competitor insights (continued)");
      y = addPdfSectionTitle(doc, title + " (continued)", left, y, contentWidth);
    }
    doc.setFillColor(13, 148, 136);
    doc.circle(left + 1.5, y - 1.1, 0.8, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(options.fontSize || 8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(lines, left + 6, y);
    y += rowHeight;
  }
  return y + 3;
}

function drawCompetitorDistributionPlot(doc, businesses, location, radiusMeters, x, y, width, height) {
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(x, y, width, height, 3, 3, "FD");

  const centerLat = Number(location?.latitude);
  const centerLon = Number(location?.longitude);
  const radius = Math.max(1, Number(radiusMeters) || 1);
  const plotRadius = Math.min(width * 0.31, height * 0.34);
  const centerX = x + width * 0.43;
  const centerY = y + height * 0.53;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text("Competitor location distribution", x + 5, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Schematic coordinate plot - not a street map", x + 5, y + 12);

  doc.setDrawColor(13, 148, 136);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.circle(centerX, centerY, plotRadius);
  doc.setLineDashPattern([], 0);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(centerX - plotRadius, centerY, centerX + plotRadius, centerY);
  doc.line(centerX, centerY - plotRadius, centerX, centerY + plotRadius);

  let plotted = 0;
  if (Number.isFinite(centerLat) && Number.isFinite(centerLon)) {
    const metersPerLatDegree = 111132;
    const metersPerLonDegree = 111320 * Math.cos((centerLat * Math.PI) / 180);
    businesses.forEach((business) => {
      if (!validCoordinates(business)) return;
      const dx = (Number(business.longitude) - centerLon) * metersPerLonDegree;
      const dy = (Number(business.latitude) - centerLat) * metersPerLatDegree;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > radius * 1.08) return;
      const px = centerX + (dx / radius) * plotRadius;
      const py = centerY - (dy / radius) * plotRadius;
      doc.setFillColor(20, 184, 166);
      doc.setDrawColor(15, 118, 110);
      doc.circle(px, py, 1.05, "FD");
      plotted += 1;
    });
  }

  doc.setFillColor(250, 204, 21);
  doc.setDrawColor(146, 64, 14);
  doc.circle(centerX, centerY, 2, "FD");

  const legendX = x + width * 0.76;
  let legendY = y + 27;
  doc.setFillColor(20, 184, 166);
  doc.setDrawColor(15, 118, 110);
  doc.circle(legendX, legendY, 1.3, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(`Company and place records (${plotted})`, legendX + 4, legendY + 1);
  legendY += 10;
  doc.setFillColor(250, 204, 21);
  doc.setDrawColor(146, 64, 14);
  doc.circle(legendX, legendY, 1.8, "FD");
  doc.text("Search centre", legendX + 4, legendY + 1);
  legendY += 10;
  doc.setDrawColor(13, 148, 136);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.circle(legendX, legendY, 3.2);
  doc.setLineDashPattern([], 0);
  doc.text(`Search radius (${radius >= 1000 ? `${(radius / 1000).toFixed(1)} km` : `${radius} m`})`, legendX + 7, legendY + 1);
}

function buildCompetitorResearchPdf({
  results,
  visibleResults,
  searchedLocation,
  searchedCategory,
  searchedRadius,
  searchId,
  densityMetrics,
  insights,
  insightsCached,
  insightsGeneratedAt,
  selectedStartupAnalysis,
  attributionUrl,
  provider,
  categoryFilter,
  sortOrder,
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const generatedAt = new Date();
  const locationName = searchedLocation?.name || "Unknown location";
  const areaKm2 = Number(densityMetrics?.areaKm2 || 0);
  const density = Number(densityMetrics?.density || 0);
  const linkedName = selectedStartupAnalysis?.startup_name || insights?.linkedStartupName || "General market overview";
  const filenameBase = pdfSafeText(selectedStartupAnalysis?.startup_name || searchedCategory || "competitor-research", "competitor-research")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "competitor-research";

  // PAGE 1: Search overview and a vector location plot.
  let y = addPdfPageHeader(doc, "Local competitor discovery and market research");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(15, 23, 42);
  doc.text("Competitor Research Report", margin, y + 5);
  y += 13;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(pdfSafeText(`${locationName} | ${searchedCategory} | ${Number(searchedRadius) >= 1000 ? `${Number(searchedRadius) / 1000} km radius` : `${searchedRadius} m radius`}`), margin, y);
  y += 8;

  const metadata = [
    [`Linked startup`, linkedName],
    [`Search ID`, searchId ? `#${searchId}` : "Not saved"],
    [`Records returned`, String(results.length)],
    [`Rows included in table`, `${visibleResults.length} of ${results.length}`],
    [`Category filter`, categoryFilter === "all" ? "All categories" : categoryFilter],
    [`Sort order`, sortOrder === "nearest" ? "Nearest first" : sortOrder === "farthest" ? "Farthest first" : "Name A-Z"],
    [`Generated`, generatedAt.toLocaleString()],
    [`Data provider`, provider || "OpenStreetMap"],
  ];
  const cardGap = 3;
  const cardWidth = (contentWidth - cardGap) / 2;
  metadata.forEach(([label, value], index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const cardX = margin + col * (cardWidth + cardGap);
    const cardY = y + row * 13;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cardX, cardY, cardWidth, 11, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), cardX + 3, cardY + 4);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(pdfSafeText(value), cardWidth - 6).slice(0, 1);
    doc.text(lines, cardX + 3, cardY + 8.5);
  });
  y += 4 * 13 + 6;

  // KPI strip.
  const kpis = [
    ["MAPPED BUSINESSES", String(results.length)],
    ["MAPPED DENSITY", `${density.toFixed(1)} / km2`],
    ["SEARCH AREA", `${areaKm2.toFixed(1)} km2`],
    ["MAPPED CATEGORIES", String(densityMetrics?.categoryCount || 0)],
  ];
  const kpiGap = 3;
  const kpiWidth = (contentWidth - kpiGap * 3) / 4;
  kpis.forEach(([label, value], index) => {
    const kx = margin + index * (kpiWidth + kpiGap);
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.roundedRect(kx, y, kpiWidth, 18, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(15, 118, 110);
    doc.text(label, kx + 3, y + 5);
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(value, kx + 3, y + 13.5);
  });
  y += 24;

  const panelY = y;
  const panelHeight = Math.min(77, pageHeight - panelY - 18);
  const plotWidth = 143;
  drawCompetitorDistributionPlot(doc, visibleResults, searchedLocation, searchedRadius, margin, panelY, plotWidth, panelHeight);

  const summaryX = margin + plotWidth + 5;
  const summaryWidth = contentWidth - plotWidth - 5;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(summaryX, panelY, summaryWidth, panelHeight, 3, 3, "FD");
  let summaryY = addPdfSectionTitle(doc, "Research summary", summaryX + 5, panelY + 9, summaryWidth - 10);
  summaryY = addPdfParagraph(doc, `Most common mapped category: ${densityMetrics?.leadingCategory ? `${categoryLabel(densityMetrics.leadingCategory[0])} (${densityMetrics.leadingCategory[1]} records)` : "Not available"}.`, summaryX + 5, summaryY, summaryWidth - 10, { fontSize: 8 });
  summaryY = addPdfParagraph(doc, `Search centre: ${locationName}. Search radius: ${Number(searchedRadius) >= 1000 ? `${Number(searchedRadius) / 1000} km` : `${searchedRadius} m`}.`, summaryX + 5, summaryY, summaryWidth - 10, { fontSize: 8 });
  summaryY = addPdfParagraph(doc, `Mapped density is approximately ${density.toFixed(1)} records per square kilometre over an estimated circular area of ${areaKm2.toFixed(1)} square kilometres.`, summaryX + 5, summaryY, summaryWidth - 10, { fontSize: 8 });
  if (selectedStartupAnalysis) {
    summaryY = addPdfParagraph(doc, `Startup industry: ${selectedStartupAnalysis.industry || "Not specified"}. Existing startup score: ${selectedStartupAnalysis.startup_score ?? "Not provided"}.`, summaryX + 5, summaryY, summaryWidth - 10, { fontSize: 8 });
  }
  if (insights?.competitionSignal) {
    summaryY = addPdfParagraph(doc, `Gemini competition signal: ${insights.competitionSignal}. This is a qualitative estimate, not a market-share measurement.`, summaryX + 5, summaryY, summaryWidth - 10, { fontSize: 8, bold: true, color: [15, 118, 110] });
  } else {
    summaryY = addPdfParagraph(doc, "Gemini competitor insights were not included because no saved AI comparison was available at export time.", summaryX + 5, summaryY, summaryWidth - 10, { fontSize: 7.5 });
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(13, 116, 144);
  doc.textWithLink("Open interactive area map in OpenStreetMap", summaryX + 5, panelY + panelHeight - 6, {
    url: `https://www.openstreetmap.org/?mlat=${searchedLocation?.latitude}&mlon=${searchedLocation?.longitude}#map=15/${searchedLocation?.latitude}/${searchedLocation?.longitude}`,
  });

  // PAGE(S): Competitor comparison table.
  doc.addPage("a4", "landscape");
  let tableY = addPdfPageHeader(doc, "Competitor comparison table");
  tableY = addPdfParagraph(doc, `The table follows the currently selected category filter and sort order. ${visibleResults.length} records are included. Sources may have incomplete coverage.`, margin, tableY, contentWidth, { fontSize: 8 });

  const columns = [
    { title: "#", width: 9, value: (_b, index) => String(index + 1) },
    { title: "Company / place", width: 38, value: (b) => `${b.name || "Unnamed record"}\n${b.source || "Source"}: ${b.osmId || b.wikidataId || "ID unavailable"}` },
    { title: "Category", width: 25, value: (b) => categoryLabel(b.category) },
    { title: "Distance", width: 22, value: (b) => b.distanceMeters != null ? distanceLabel(b.distanceMeters) : "Not available" },
    { title: "Address", width: 51, value: (b) => b.address || "Not listed by source" },
    { title: "Phone / website", width: 48, value: (b) => `Phone: ${b.phone || "not listed"}\nWeb: ${b.website || "not listed"}` },
    { title: "Opening hours", width: 42, value: (b) => b.openingHours || "Not listed" },
    { title: "Source", width: 38, value: (b) => b.sourceUrl || "Not available" },
  ];
  const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);
  const tableX = (pageWidth - tableWidth) / 2;
  const drawTableHeader = () => {
    doc.setFillColor(15, 118, 110);
    doc.rect(tableX, tableY, tableWidth, 8, "F");
    let cx = tableX;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    columns.forEach((column) => {
      doc.text(column.title, cx + 2, tableY + 5.2);
      cx += column.width;
    });
    tableY += 8;
  };
  drawTableHeader();

  visibleResults.forEach((business, index) => {
    const cells = columns.map((column) => pdfSafeText(column.value(business, index)));
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.7);
    const cellLines = cells.map((text, cellIndex) => doc.splitTextToSize(text, columns[cellIndex].width - 4));
    const maxLines = Math.max(1, ...cellLines.map((lines) => lines.length));
    const rowHeight = Math.max(8, maxLines * 3.15 + 4);
    if (tableY + rowHeight > pageHeight - 15) {
      doc.addPage("a4", "landscape");
      tableY = addPdfPageHeader(doc, "Competitor comparison table (continued)");
      drawTableHeader();
    }
    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(tableX, tableY, tableWidth, rowHeight, "F");
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(tableX, tableY + rowHeight, tableX + tableWidth, tableY + rowHeight);
    let cx = tableX;
    cellLines.forEach((lines, cellIndex) => {
      doc.setFont("helvetica", cellIndex === 1 ? "bold" : "normal");
      doc.setFontSize(6.7);
      doc.setTextColor(cellIndex === 0 ? 15 : 51, cellIndex === 0 ? 118 : 65, cellIndex === 0 ? 110 : 85);
      doc.text(lines, cx + 2, tableY + 4.2);
      cx += columns[cellIndex].width;
    });
    tableY += rowHeight;
  });
  if (visibleResults.length === 0) {
    addPdfParagraph(doc, "No businesses match the selected category filter.", margin, tableY + 7, contentWidth);
  }

  // PAGE(S): Gemini insights when present.
  if (insights) {
    doc.addPage("a4", "landscape");
    let insightY = addPdfPageHeader(doc, "Gemini-powered competitor insights");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text("AI Market Assessment", margin, insightY + 4);
    insightY += 12;

    const signal = pdfSafeText(insights.competitionSignal || "Insufficient data");
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.roundedRect(margin, insightY - 4, 58, 17, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(15, 118, 110);
    doc.text("COMPETITION SIGNAL", margin + 3, insightY + 1);
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(signal, margin + 3, insightY + 9);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`${insights.businessRecordsConsidered ?? "-"} of ${insights.totalMappedRecords ?? results.length} records considered | ${insights.analysisType === "startup_comparison" ? "Linked startup comparison" : "General market overview"} | ${insightsCached ? "Saved AI result" : "Generated by Gemini"}`, margin + 64, insightY + 4);
    if (insightsGeneratedAt || insights.generatedAt) {
      doc.text(`Generated: ${formatDate(insightsGeneratedAt || insights.generatedAt)}`, margin + 64, insightY + 9);
    }
    insightY += 20;
    insightY = addPdfParagraph(doc, insights.summary, margin, insightY, contentWidth, { fontSize: 9, lineHeight: 4.5 });
    insightY = addPdfParagraph(doc, insights.competitionSignalReason, margin, insightY, contentWidth, { fontSize: 8, color: [71, 85, 105] });
    insightY += 2;

    insightY = addPdfBulletSection(doc, "Observed patterns", insights.observations, insightY);
    if (Array.isArray(insights.possibleComparables) && insights.possibleComparables.length) {
      const comparableLines = insights.possibleComparables.map((item) => `${item.name} | ${categoryLabel(item.category)} | ${distanceLabel(item.distanceMeters)} | ${item.reason}`);
      insightY = addPdfBulletSection(doc, "Possible mapped comparables", comparableLines, insightY);
    }
    insightY = addPdfBulletSection(doc, "Opportunity ideas to validate", insights.opportunityIdeas, insightY);
    insightY = addPdfBulletSection(doc, "Recommended next steps", insights.recommendedActions, insightY);
    insightY = addPdfBulletSection(doc, "Data limitations", insights.limitations, insightY, {
      fontSize: 7.6,
      lineHeight: 3.5,
      itemGap: 1,
    });
    const limitationNote = "AI interpretations are hypotheses, not verified business facts. Mapped business records are not a complete census, and OpenStreetMap does not provide customer ratings or reviews in this integration.";
    const limitationNoteLines = doc.splitTextToSize(pdfSafeText(limitationNote), contentWidth);
    if (insightY + 2 + limitationNoteLines.length * 3.5 > pageHeight - 15) {
      doc.addPage();
      insightY = addPdfPageHeader(doc, "AI competitor insights (continued)");
    }
    addPdfParagraph(doc, limitationNote, margin, insightY + 2, contentWidth, {
      fontSize: 7.2,
      lineHeight: 3.5,
      color: [100, 116, 139],
    });
  } else {
    doc.addPage("a4", "landscape");
    const noteY = addPdfPageHeader(doc, "AI competitor insights");
    addPdfSectionTitle(doc, "Gemini comparison not generated", margin, noteY + 4, contentWidth);
    addPdfParagraph(doc, "No saved Gemini comparison was available when this report was exported. Generate AI competitor insights in StartForge AI and export again to include the analysis.", margin, noteY + 14, contentWidth);
  }

  addPdfFooter(doc, attributionUrl);
  doc.save(`${filenameBase}-competitor-research-report.pdf`);
}

export default function CompetitorAnalysis() {
  const { token } = useAuth();
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [radiusMeters, setRadiusMeters] = useState("3000");
  const [results, setResults] = useState([]);
  const [searchedLocation, setSearchedLocation] = useState(null);
  const [searchedCategory, setSearchedCategory] = useState("");
  const [searchedRadius, setSearchedRadius] = useState(3000);
  const [searchId, setSearchId] = useState(null);
  const [provider, setProvider] = useState("Google Places API (New)");
  const [attribution, setAttribution] = useState("Google Maps");
  const [attributionUrl, setAttributionUrl] = useState("https://maps.google.com/");
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("nearest");
  const [activeBusinessId, setActiveBusinessId] = useState(null);
  const [selectionSource, setSelectionSource] = useState("map");
  const [startupAnalyses, setStartupAnalyses] = useState([]);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState("");
  const [insights, setInsights] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insightError, setInsightError] = useState("");
  const [insightsCached, setInsightsCached] = useState(false);
  const [insightsGeneratedAt, setInsightsGeneratedAt] = useState(null);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfExportError, setPdfExportError] = useState("");
  const [reviewPlaceId, setReviewPlaceId] = useState(null);
  const [reviewPlace, setReviewPlace] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const reviewRequestRef = useRef(0);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setHistoryLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/competitors/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await parseResponse(response);
      setHistory(Array.isArray(data.searches) ? data.searches : []);
    } catch (err) {
      console.warn("Could not load competitor search history:", err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, [token]);

  const loadStartupAnalyses = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE}/api/analyze/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await parseResponse(response);
      setStartupAnalyses(Array.isArray(data.analyses) ? data.analyses : []);
    } catch (err) {
      console.warn("Could not load startup reports for competitor comparison:", err.message);
      setStartupAnalyses([]);
    }
  }, [token]);

  useEffect(() => {
    loadHistory();
    loadStartupAnalyses();
  }, [loadHistory, loadStartupAnalyses]);

  async function handleSearch(event) {
    event.preventDefault();
    closeReviews();
    setError("");
    setInsightError("");
    setInsights(null);
    setInsightsGeneratedAt(null);
    setInsightsCached(false);

    if (!token) {
      setError("Your login session is unavailable. Please log in again.");
      return;
    }

    if (!category.trim() || !location.trim()) {
      setError("Enter a business category and a city or area to search.");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/competitors/search`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          location: location.trim(),
          category: category.trim(),
          radiusMeters: Number(radiusMeters),
          analysisId: selectedAnalysisId ? Number(selectedAnalysisId) : null,
        }),
      });

      const data = await parseResponse(response);

      const nextResults = Array.isArray(data.results) ? data.results : [];
      setResults(nextResults);
      setCategoryFilter("all");
      setSortOrder("nearest");
      setActiveBusinessId(null);
      setSearchedLocation(data.location || null);
      setSearchedCategory(data.category || category.trim());
      setSearchedRadius(Number(data.radiusMeters || radiusMeters));
      setSearchId(data.searchId || null);
      setProvider(data.provider || "Google Places API (New)");
      setAttribution(data.attribution || "Google Maps");
      setAttributionUrl(data.attributionUrl || "https://maps.google.com/");
      setNotice(
        data.note ||
          "Google Places results vary by area and are not a complete directory of companies or startups."
      );
      await loadHistory();
    } catch (err) {
      const retryMessage = err.retryAfterSeconds
        ? ` Try again in about ${err.retryAfterSeconds} seconds.`
        : "";
      setError(`${err.message || "Unable to search right now. Please try again."}${retryMessage}`);
      setResults([]);
      setSearchedLocation(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateInsights() {
    setInsightError("");

    if (!token) {
      setInsightError("Your login session is unavailable. Please log in again.");
      return;
    }
    if (!searchId || !results.length) {
      setInsightError("Run a competitor search with at least one mapped business first.");
      return;
    }

    try {
      setInsightLoading(true);
      const response = await fetch(`${API_BASE}/api/competitors/${searchId}/insights`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ regenerate: Boolean(insights) }),
      });
      const data = await parseResponse(response);
      setInsights(data.insights || null);
      setInsightsCached(Boolean(data.cached));
      setInsightsGeneratedAt(data.generatedAt || data.insights?.generatedAt || null);
    } catch (err) {
      setInsightError(err.message || "Unable to generate AI competitor insights.");
    } finally {
      setInsightLoading(false);
    }
  }

  async function handleViewReviews(business) {
    const placeId = String(business?.placeId || "");
    if (!placeId) return;
    if (reviewPlaceId === placeId) {
      closeReviews();
      return;
    }
    const requestId = reviewRequestRef.current + 1;
    reviewRequestRef.current = requestId;
    setReviewPlaceId(placeId);
    setReviewPlace(null);
    setReviewError("");
    if (!token) {
      setReviewError("Your login session is unavailable. Please log in again.");
      return;
    }
    try {
      setReviewLoading(true);
      const response = await fetch(`${API_BASE}/api/competitors/reviews`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ placeId }),
      });
      const data = await parseResponse(response);
      if (reviewRequestRef.current === requestId) setReviewPlace(data.place || null);
    } catch (err) {
      if (reviewRequestRef.current === requestId) setReviewError(err.message || "Unable to load Google reviews.");
    } finally {
      if (reviewRequestRef.current === requestId) setReviewLoading(false);
    }
  }

  function closeReviews() {
    reviewRequestRef.current += 1;
    setReviewPlaceId(null);
    setReviewPlace(null);
    setReviewError("");
    setReviewLoading(false);
  }

  async function handleExportPdf() {
    setPdfExportError("");
    if (!results.length || !searchedLocation) {
      setPdfExportError("Run a competitor search before exporting a report.");
      return;
    }
    if (!searchId) {
      setPdfExportError("This competitor search is not saved. Run the search again before exporting.");
      return;
    }
    if (!token) {
      setPdfExportError("Your login session is unavailable. Please log in again.");
      return;
    }

    try {
      setPdfExporting(true);
      // Resolve against this saved search so the report uses its persisted AI result.
      // The endpoint returns cached insights, and generates/persists them when absent.
      const response = await fetch(`${API_BASE}/api/competitors/${searchId}/insights`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ regenerate: false }),
      });
      const data = await parseResponse(response);
      if (!data.insights || typeof data.insights !== "object") {
        throw new Error("Gemini did not return competitor insights, so the PDF was not created.");
      }
      setInsights(data.insights);
      setInsightsCached(Boolean(data.cached));
      setInsightsGeneratedAt(data.generatedAt || data.insights.generatedAt || null);
      buildCompetitorResearchPdf({
        results,
        visibleResults,
        searchedLocation,
        searchedCategory,
        searchedRadius,
        searchId,
        densityMetrics,
        insights: data.insights,
        insightsCached: Boolean(data.cached),
        insightsGeneratedAt: data.generatedAt || data.insights.generatedAt || null,
        selectedStartupAnalysis,
        attributionUrl,
        provider,
        categoryFilter,
        sortOrder,
      });
    } catch (err) {
      console.error("Competitor PDF export failed:", err);
      setPdfExportError(err.message || "Could not load Gemini insights or create the competitor research PDF.");
    } finally {
      setPdfExporting(false);
    }
  }

  const selectedStartupAnalysis = useMemo(
    () => startupAnalyses.find((item) => String(item.id) === String(selectedAnalysisId)) || null,
    [startupAnalyses, selectedAnalysisId]
  );

  const mapUrl = searchedLocation
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${searchedCategory} near ${searchedLocation.name}`)}`
    : null;

  const availableCategories = useMemo(() => {
    return [...new Set(results.map((business) => String(business.category || "business").trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [results]);

  const visibleResults = useMemo(() => {
    const filtered = results.filter((business) =>
      categoryFilter === "all" || String(business.category || "business").trim() === categoryFilter
    );

    return [...filtered].sort((a, b) => {
      if (sortOrder === "name") {
        return String(a.name || "").localeCompare(String(b.name || ""));
      }

      return 0;
    });
  }, [results, categoryFilter, sortOrder]);

  const densityMetrics = useMemo(() => {
    const radiusKm = Number(searchedRadius) / 1000;
    const areaKm2 = Math.PI * radiusKm * radiusKm;
    const density = areaKm2 > 0 ? results.length / areaKm2 : 0;
    const categoryCounts = results.reduce((counts, business) => {
      const key = String(business.category || "business").trim() || "business";
      counts[key] = (counts[key] || 0) + 1;
      return counts;
    }, {});
    const leadingCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];

    return {
      areaKm2,
      density,
      categoryCount: Object.keys(categoryCounts).length,
      leadingCategory,
    };
  }, [results, searchedRadius]);

  useEffect(() => {
    if (!activeBusinessId) return;
    const index = results.findIndex((business, resultIndex) => getBusinessKey(business, resultIndex) === activeBusinessId);
    if (index < 0) return;

    const isVisible = visibleResults.some((business) =>
      getBusinessKey(business, results.indexOf(business)) === activeBusinessId
    );
    if (!isVisible) {
      setActiveBusinessId(null);
      return;
    }

    if (selectionSource === "map") {
      const cardId = `competitor-card-${encodeURIComponent(activeBusinessId)}`;
      document.getElementById(cardId)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeBusinessId, results, visibleResults, selectionSource]);

  function selectBusiness(business, source = "card", index = 0) {
    setActiveBusinessId(getBusinessKey(business, index));
    setSelectionSource(source);
  }

  function usePreviousSearch(item) {
    setCategory(item.category || "");
    setLocation(item.location_name || "");
    setRadiusMeters(String(item.radius_meters || 3000));
    setSelectedAnalysisId(item.analysis_id ? String(item.analysis_id) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 pb-16 pt-28 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="rounded-3xl border border-teal-100 bg-gradient-to-br from-white via-white to-teal-50 p-7 shadow-sm sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
            <MapPinned size={14} /> Local technology market research
          </div>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Find tech companies and startups nearby
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Search Google Places for businesses near a city or area. Try “software companies”, “IT companies”, “SaaS companies” or any other category, then open verified listings in Google Maps.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-7 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-[1fr_1fr_150px_1fr_auto] xl:items-end"
          >
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Technology category
              </span>
              <input
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="e.g. software companies, IT companies, restaurants"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                maxLength={80}
                required
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                City / area
              </span>
              <input
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="e.g. Mangaluru, Karnataka"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                maxLength={160}
                required
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Search radius
              </span>
              <select
                value={radiusMeters}
                onChange={(event) => setRadiusMeters(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:bg-white"
              >
                {RADII.map((radius) => (
                  <option key={radius} value={radius}>
                    {radius >= 1000 ? `${radius / 1000} km` : `${radius} m`}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Link startup report (optional)
              </span>
              <select
                value={selectedAnalysisId}
                onChange={(event) => setSelectedAnalysisId(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:bg-white"
              >
                <option value="">General market overview</option>
                {startupAnalyses.map((analysis) => (
                  <option key={analysis.id} value={analysis.id}>
                    {(analysis.startup_name || "Untitled startup").slice(0, 55)} · {analysis.industry || "Industry not specified"}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <LoaderCircle size={17} className="animate-spin" /> : <Search size={17} />}
              {loading ? "Searching..." : "Find competitors"}
            </button>
          </form>
        </section>

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {searchedLocation && (
          <section className="mt-8">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Search results</p>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-950">
                  {results.length} Google Places results
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {searchedLocation.name} · Within {searchedRadius >= 1000 ? `${searchedRadius / 1000} km` : `${searchedRadius} m`} · {searchedCategory}
                </p>
                {searchId && <p className="mt-1 text-xs text-slate-400">Search #{searchId} · run it again from your history to refresh listings</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {mapUrl && (
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-teal-700 hover:bg-teal-50"
                  >
                    <MapPin size={16} /> Open in Google Maps <ExternalLink size={14} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled
                  title="Google Places listings can’t be exported from this screen."
                  className="inline-flex w-fit cursor-not-allowed items-center gap-2 rounded-xl bg-slate-300 px-4 py-2.5 text-sm font-bold text-white"
                >
                  {pdfExporting ? <LoaderCircle size={16} className="animate-spin" /> : <FileDown size={16} />}
                  {pdfExporting ? "Preparing PDF..." : "PDF export unavailable"}
                </button>
              </div>
            </div>

            {notice && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
                {notice}
              </div>
            )}

            {pdfExportError && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{pdfExportError}</span>
              </div>
            )}

            <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-900">
              Google Maps listings appear here with Google attribution. They are fetched live and are not stored in reports or exported. Use the map below or open any listing directly in Google Maps.
            </div>

            <PlacesResultsMap location={searchedLocation} results={results} radiusMeters={searchedRadius} />

            <section className="mt-6 grid gap-3 sm:grid-cols-3">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-500">Companies and places found</p>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Store size={18} /></span>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-slate-900">{results.length}</p>
                <p className="mt-1 text-xs text-slate-500">Live Google Places results for this query</p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-500">Search radius</p>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700"><BarChart3 size={18} /></span>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-slate-900">{searchedRadius >= 1000 ? `${searchedRadius / 1000} km` : `${searchedRadius} m`}</p>
                <p className="mt-1 text-xs text-slate-500">Used to bias nearby results</p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-500">Data source</p>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Layers3 size={18} /></span>
                </div>
                <p className="mt-3 text-xl font-extrabold text-slate-900">Google Places</p>
                <p className="mt-1 text-xs text-slate-500">Not a complete startup directory</p>
              </article>
            </section>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Google Places ranks matches based on your search words and selected area. Results are not a complete count of companies in that location.
            </p>

            <section className="mt-8 rounded-3xl border border-teal-100 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Globe2 size={19} /></span>
                <div>
                  <h3 className="font-bold text-slate-900">Live company listings from Google Places</h3>
                  <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
                    These results are shown directly from Google Places and can’t be stored in startup reports, exported, or sent to AI comparison. Search history keeps only the search details and Google place IDs; run a saved search again to get fresh listings.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateInsights}
                    disabled
                    className="mt-4 inline-flex cursor-not-allowed items-center gap-2 rounded-xl bg-slate-300 px-4 py-2.5 text-sm font-bold text-white"
                    title="Google Places listings cannot be sent to AI comparison."
                  >
                    <Sparkles size={16} /> AI comparison unavailable for Places listings
                  </button>
                  {insightLoading && <p className="mt-2 text-xs text-slate-500">Loading comparison…</p>}
                  {insightError && <p className="mt-2 text-xs text-rose-700">{insightError}</p>}
                  {insightsCached && insightsGeneratedAt && <p className="mt-2 text-xs text-slate-500">A prior comparison exists from {formatDate(insightsGeneratedAt)}.</p>}
                </div>
              </div>
            </section>

            <div className="mt-7">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">Business cards</h3>
                  <p className="mt-1 text-xs text-slate-500">Select a listing to highlight the matching row in the comparison table.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"><ListFilter size={12} /> Filter category</span>
                    <select
                      value={categoryFilter}
                      onChange={(event) => setCategoryFilter(event.target.value)}
                      className="w-full min-w-44 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    >
                      <option value="all">All categories ({results.length})</option>
                      {availableCategories.map((value) => (
                        <option key={value} value={value}>{categoryLabel(value)} ({results.filter((business) => String(business.category || "business").trim() === value).length})</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"><ArrowDownUp size={12} /> Sort businesses</span>
                    <select
                      value={sortOrder}
                      onChange={(event) => setSortOrder(event.target.value)}
                      className="w-full min-w-44 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    >
                      <option value="nearest">Search relevance</option>
                      <option value="name">Name A–Z</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="mb-3 flex items-center justify-between gap-3 text-xs text-slate-500">
                <span>Showing {visibleResults.length} of {results.length} Google Places listings</span>
                {activeBusinessId && (
                  <button type="button" onClick={() => setActiveBusinessId(null)} className="font-semibold text-teal-700 hover:text-teal-900">Clear selection</button>
                )}
              </div>

              {visibleResults.length > 0 && (
                <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900">Competitor comparison table</h4>
                      <p className="mt-1 text-xs text-slate-500">
                        Compare company and place details side by side. The row numbers match the map markers and cards.
                      </p>
                    </div>
                    <span className="inline-flex w-fit items-center rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                      {visibleResults.length} records
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-[1050px] w-full border-collapse text-left text-sm" aria-label="Competitor comparison table">
                      <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th scope="col" className="w-16 px-4 py-3 font-bold">#</th>
                          <th scope="col" className="min-w-48 px-4 py-3 font-bold">Company / place</th>
                          <th scope="col" className="min-w-32 px-4 py-3 font-bold">Category</th>
                          <th scope="col" className="min-w-52 px-4 py-3 font-bold">Address</th>
                          <th scope="col" className="min-w-36 px-4 py-3 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleResults.map((business, displayIndex) => {
                          const originalIndex = results.indexOf(business);
                          const key = getBusinessKey(business, originalIndex);
                          const isSelected = activeBusinessId === key;
                          const sourceUrl = business.sourceUrl || null;

                          return (
                            <tr
                              key={`comparison-${key}`}
                              className={`transition-colors ${isSelected ? "bg-teal-50" : "bg-white hover:bg-slate-50"}`}
                            >
                              <td className="px-4 py-3 align-top">
                                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-extrabold tabular-nums ${isSelected ? "border-amber-700 bg-amber-300 text-amber-950" : "border-teal-700 bg-teal-500 text-white"}`}>
                                  {displayIndex + 1}
                                </span>
                              </td>
                              <td className="px-4 py-3 align-top">
                                <p className="font-bold text-slate-900">{business.name || "Unnamed record"}</p>
                                <p className="mt-1 text-[11px] text-slate-400">{business.source || "Google Places"}</p>
                                {business.description && <p className="mt-1 max-w-64 text-xs leading-5 text-slate-600">{business.description}</p>}
                              </td>
                              <td className="px-4 py-3 align-top text-slate-700">{categoryLabel(business.category)}</td>
                              <td className="px-4 py-3 align-top text-slate-600">
                                <span className="block max-w-64 whitespace-normal">{business.address || "Address not listed by source"}</span>
                              </td>
                              <td className="px-4 py-3 text-right align-top">
                                <div className="inline-flex flex-col items-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => selectBusiness(business, "table", originalIndex)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${isSelected ? "border-teal-600 bg-teal-600 text-white" : "border-teal-100 text-teal-700 hover:bg-teal-50"}`}
                                  >
                                    <Crosshair size={13} /> {isSelected ? "Selected" : "Select listing"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleViewReviews(business)}
                                    disabled={reviewLoading}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-60"
                                  >
                                    <Star size={12} /> {reviewLoading && reviewPlaceId === business.placeId ? "Loading reviews…" : reviewPlaceId === business.placeId ? "Hide reviews" : "View reviews"}
                                  </button>
                                  {sourceUrl && (
                                    <a href={sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-teal-700">
                                      Open in Google Maps <ExternalLink size={11} />
                                    </a>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-[11px] leading-5 text-slate-500">
                    Company details appear only when published by the listed source. Missing contact details are not inferred. Verify company status and location before relying on a result.
                  </div>
                </section>
              )}

              {reviewPlaceId && (
                <section className="mb-6 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm" aria-live="polite">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Google Maps reviews</p>
                      <h4 className="mt-1 text-lg font-extrabold text-slate-900">{reviewPlace?.name || results.find((item) => item.placeId === reviewPlaceId)?.name || "Listing reviews"}</h4>
                    </div>
                    <button type="button" onClick={closeReviews} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Close</button>
                  </div>
                  {reviewLoading && <p className="mt-4 text-sm text-slate-600">Loading reviews from Google…</p>}
                  {reviewError && <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{reviewError}</p>}
                  {reviewPlace && (
                    <>
                      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                        {reviewPlace.rating !== null && <span className="inline-flex items-center gap-1 font-bold"><Star size={16} className="fill-amber-400 text-amber-500" /> {reviewPlace.rating.toFixed(1)}</span>}
                        {reviewPlace.userRatingCount !== null && <span>· {reviewPlace.userRatingCount} Google ratings</span>}
                        <span className="text-slate-500">Reviews are in Google’s relevance order; Google returns up to five.</span>
                      </div>

                      {reviewPlace.reviewSummary?.text && (
                        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-slate-800">
                          <h5 className="font-bold">Review summary</h5>
                          <p className="mt-1">{reviewPlace.reviewSummary.text.text || reviewPlace.reviewSummary.text}</p>
                          {reviewPlace.reviewSummary.disclosureText && <p className="mt-2 text-xs text-slate-600">{reviewPlace.reviewSummary.disclosureText.text || reviewPlace.reviewSummary.disclosureText}</p>}
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-teal-800">
                            <a href="https://support.google.com/local-listings/answer/9851099" target="_blank" rel="noreferrer" className="hover:underline">About this summary</a>
                            {reviewPlace.reviewSummary.flagContentUri && <a href={reviewPlace.reviewSummary.flagContentUri} target="_blank" rel="noreferrer" className="hover:underline">Report summary</a>}
                            {reviewPlace.reviewSummary.reviewsUri && <a href={reviewPlace.reviewSummary.reviewsUri} target="_blank" rel="noreferrer" className="hover:underline">See reviews</a>}
                          </div>
                        </div>
                      )}

                      {reviewPlace.reviews?.length ? (
                        <div className="mt-4 space-y-3">
                          {reviewPlace.reviews.slice(0, 5).map((review, index) => {
                            const author = review.authorAttribution || {};
                            return (
                              <article key={`${review.googleMapsUri || author.uri || index}`} className="rounded-xl border border-slate-200 p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex min-w-0 items-center gap-3">
                                    {author.photoUri && <img src={author.photoUri} alt="" className="h-9 w-9 rounded-full object-cover" referrerPolicy="no-referrer" />}
                                    <div className="min-w-0">
                                      {author.uri ? <a href={author.uri} target="_blank" rel="noreferrer" className="font-semibold text-slate-900 hover:text-teal-700">{author.displayName || "Google reviewer"}</a> : <p className="font-semibold text-slate-900">{author.displayName || "Google reviewer"}</p>}
                                      {review.relativePublishTimeDescription && <p className="text-xs text-slate-500">{review.relativePublishTimeDescription}</p>}
                                    </div>
                                  </div>
                                  {review.rating !== undefined && <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-slate-800"><Star size={14} className="fill-amber-400 text-amber-500" />{review.rating}</span>}
                                </div>
                                {review.text?.text && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">{review.text.text}</p>}
                                <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-teal-800">
                                  {review.googleMapsUri && <a href={review.googleMapsUri} target="_blank" rel="noreferrer" className="hover:underline">View review on Google Maps</a>}
                                  {review.flagContentUri && <a href={review.flagContentUri} target="_blank" rel="noreferrer" className="hover:underline">Report review</a>}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      ) : <p className="mt-4 text-sm text-slate-600">Google returned the rating count but no review text snippets for this listing. Open the listing in Google Maps to read any reviews available there.</p>}
                      <p className="mt-4 text-xs text-slate-500">Reviews and rating are provided by Google Maps. <a href={reviewPlace.googleMapsUri} target="_blank" rel="noreferrer" className="font-semibold text-teal-700 hover:underline">Open listing in Google Maps</a></p>
                    </>
                  )}
                </section>
              )}

              {visibleResults.length ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {visibleResults.map((business, index) => {
                    const key = getBusinessKey(business, results.indexOf(business));
                    return (
                      <BusinessCard
                        key={key}
                        index={results.indexOf(business)}
                        displayNumber={index + 1}
                        business={business}
                        isSelected={activeBusinessId === key}
                        onSelect={(selectedBusiness) => selectBusiness(selectedBusiness, "card", results.indexOf(selectedBusiness))}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  {results.length ? "No businesses match this category filter. Choose another category." : "No Google Places matches found. Try “software companies”, “IT companies”, or a broader area."}
                </div>
              )}
            </div>

            <p className="mt-5 text-xs text-slate-500">
              Data provider: {provider}.{" "}
              <a
                href={attributionUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-teal-700 hover:underline"
              >
                {attribution}
              </a>
            </p>
          </section>
        )}

        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Your workspace</p>
              <h2 className="mt-1 text-xl font-extrabold text-slate-950">Recent competitor searches</h2>
            </div>
            <button
              type="button"
              onClick={loadHistory}
              disabled={historyLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-teal-200 hover:text-teal-700 disabled:opacity-60"
            >
              <RefreshCw size={14} className={historyLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {history.length ? (
            <div className="space-y-2">
              {history.slice(0, 5).map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800">
                      {item.category} near {item.location_name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {Number(item.radius_meters) >= 1000 ? `${Number(item.radius_meters) / 1000} km radius` : `${item.radius_meters} m radius`} · {item.result_count ?? 0} results · {formatDate(item.searched_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => usePreviousSearch(item)}
                    className="inline-flex w-fit items-center gap-2 rounded-lg border border-teal-100 px-3 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-50"
                  >
                    <History size={14} /> Use search
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              {historyLoading ? "Loading your saved searches..." : "Your saved competitor searches will appear here."}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
