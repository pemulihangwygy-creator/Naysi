import topoCountries from "world-atlas/countries-50m.json";
import topoLand from "world-atlas/land-110m.json";
import { feature } from "topojson-client";

export type Pt = [number, number];
export type Proj = (lon: number, lat: number) => Pt;
export type BBox = [number, number, number, number]; // lonMin, lonMax, latMin, latMax

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const countriesFc: any = feature(topoCountries as any, (topoCountries as any).objects.countries);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const landGeo: any = feature(topoLand as any, (topoLand as any).objects.land);

const byId = new Map<string, any>();
for (const f of countriesFc.features) byId.set(String(f.id).padStart(3, "0"), f);

export const IDS = {
  japan: "392",
  uk: "826",
  indonesia: "360",
  malaysia: "458",
  brunei: "096",
  greenland: "304",
  papuaNG: "598",
  madagascar: "450",
  canada: "124",
};

/** Fit bbox into w x h preserving aspect (lonScale compresses longitude degrees). */
export function bboxProj(bbox: BBox, w: number, h: number, lonScale = 1): Proj {
  const [lonMin, lonMax, latMin, latMax] = bbox;
  const scale = Math.min(w / ((lonMax - lonMin) * lonScale), h / (latMax - latMin));
  const ox = (w - (lonMax - lonMin) * lonScale * scale) / 2;
  const oy = (h - (latMax - latMin) * scale) / 2;
  return (lon, lat) => [ox + (lon - lonMin) * lonScale * scale, oy + (latMax - lat) * scale];
}

/** Same km-per-pixel scale for every island (for the true-scale overlay). */
export function centeredProj(cLon: number, cLat: number, cx: number, cy: number, pxPerDegLat: number, refLatDeg = 20): Proj {
  const k = Math.cos((refLatDeg * Math.PI) / 180);
  return (lon, lat) => [cx + (lon - cLon) * pxPerDegLat * k, cy - (lat - cLat) * pxPerDegLat];
}

function ringsOf(geometry: any): Pt[][][] {
  if (!geometry) return [];
  const polys = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  // outer ring only (first ring of each polygon)
  return polys.map((p: Pt[][]) => [p[0]]);
}

function centroid(ring: Pt[]): Pt {
  let x = 0, y = 0;
  for (const [px, py] of ring) { x += px; y += py; }
  return [x / ring.length, y / ring.length];
}

function ringToPath(ring: Pt[], proj: Proj): string {
  let d = "";
  ring.forEach(([lon, lat], i) => {
    const [x, y] = proj(lon, lat);
    const prev = ring[i - 1];
    // break the path at the dateline instead of drawing a line across the whole map
    const jump = prev && Math.abs(lon - prev[0]) > 180;
    d += `${i === 0 || jump ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return d + "Z";
}

const cache = new Map<string, string>();

export function pathForIds(ids: string[], proj: Proj, filterBbox?: BBox, largest = false): string {
  const key = ids.join(",") + "|" + (filterBbox ? filterBbox.join(",") : "") + "|" + (largest ? "L" : "") + "|" + proj(0, 0).join(",") + "|" + proj(10, 10).join(",");
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let d = "";
  for (const id of ids) {
    const f = byId.get(id);
    if (!f) continue;
    const rings: Pt[][] = [];
    for (const [ring] of ringsOf(f.geometry)) {
      if (filterBbox) {
        const [cx, cy] = centroid(ring);
        const [lonMin, lonMax, latMin, latMax] = filterBbox;
        if (cx < lonMin || cx > lonMax || cy < latMin || cy > latMax) continue;
      }
      rings.push(ring);
    }
    if (largest && rings.length > 1) {
      rings.sort((a, b) => b.length - a.length);
      d += ringToPath(rings[0], proj);
    } else {
      for (const ring of rings) d += ringToPath(ring, proj);
    }
  }
  cache.set(key, d);
  return d;
}

export function pathForGeometry(geometry: any, proj: Proj): string {
  let d = "";
  for (const [ring] of ringsOf(geometry)) {
    const [cx, cy] = centroid(ring);
    void cx;
    if (cy < -60) continue; // Antarktika: buang agar peta dunia tidak terpotong aneh
    d += ringToPath(ring, proj);
  }
  return d;
}

export function landPath(proj: Proj): string {
  const geom = landGeo.type === "FeatureCollection" ? landGeo.features[0].geometry : landGeo.geometry ?? landGeo;
  return pathForGeometry(geom, proj);
}

/** Island map presets: ids + bbox + longitude compression for readable aspect. */
export const PRESETS = {
  japan: { ids: [IDS.japan], bbox: [127.5, 147, 29, 46.2] as BBox, lonScale: 0.8, filter: [127.5, 147, 29, 46.2] as BBox },
  uk: { ids: [IDS.uk], bbox: [-8.8, 2.4, 49.2, 61.4] as BBox, lonScale: 0.59, filter: [-8.8, 2.4, 49.2, 61.4] as BBox },
  borneoAll: { ids: [IDS.indonesia, IDS.malaysia, IDS.brunei], bbox: [107.8, 119.7, -5.2, 8.4] as BBox, lonScale: 1, filter: [107.8, 119.7, -5.2, 8.4] as BBox, largest: true },
  borneoID: { ids: [IDS.indonesia], bbox: [107.8, 119.7, -5.2, 8.4] as BBox, lonScale: 1, filter: [107.8, 119.7, -5.2, 8.4] as BBox, largest: true },
  borneoMY: { ids: [IDS.malaysia], bbox: [107.8, 119.7, -5.2, 8.4] as BBox, lonScale: 1, filter: [107.8, 119.7, -5.2, 8.4] as BBox, largest: true },
  borneoBN: { ids: [IDS.brunei], bbox: [107.8, 119.7, -5.2, 8.4] as BBox, lonScale: 1, filter: [107.8, 119.7, -5.2, 8.4] as BBox },
  greenland: { ids: [IDS.greenland], bbox: [-58, -19.5, 59, 83.8] as BBox, lonScale: 0.5, filter: [-58, -19.5, 59, 83.8] as BBox },
  newGuinea: { ids: [IDS.papuaNG, IDS.indonesia], bbox: [130.3, 150.5, -9.5, 0.5] as BBox, lonScale: 0.98, filter: [130.3, 150.5, -9.5, 0.5] as BBox },
  madagascar: { ids: [IDS.madagascar], bbox: [42.8, 51, -26.2, -11.6] as BBox, lonScale: 0.92, filter: [42.8, 51, -26.2, -11.6] as BBox },
  baffin: { ids: [IDS.canada], bbox: [-86, -60, 65.5, 73.8] as BBox, lonScale: 0.45, filter: [-86, -60, 65.5, 73.8] as BBox },
  world: { bbox: [-177, 177, -54, 80] as BBox, lonScale: 1 },
};
