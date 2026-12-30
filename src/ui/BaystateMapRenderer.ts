import {
  BADLANDS_REGION,
  BAYSTATE_DISTRICTS,
  BAYSTATE_HARBOR_BEACONS,
  BAYSTATE_LAKE_ISLAND_POLY,
  BAYSTATE_LAKE_POLY,
  BAYSTATE_LANDMARKS,
  BAYSTATE_PERIMETER_POLY,
  BAYSTATE_ROADS,
  CAPE_COD_OUTLANDS,
  CHARLES_RIVER_PATH,
  CORPORATE_CENTRE_ORIGIN,
  MAP_HEIGHT,
  MAP_WIDTH,
  NEIGHBOR_STATES,
  NEW_HARBOR_MEGATOWER_ORIGIN,
  OCEAN_CONTOUR_LINES,
  generateDistrictBuildings,
  type BadlandsRegionDef,
  type BaystateDistrict,
  type BaystatePin,
  type BaystateRoad,
  type BuildingFootprint,
  type MapVec2,
} from '@/data/baystateMapData';

export interface MapCameraState {
  /** World X coordinate centered in viewport */
  x: number;
  /** World Y coordinate centered in viewport */
  y: number;
  /** Relative zoom factor (1.0 = full Baystate City overview fit) */
  zoom: number;
}

export interface MapRenderState {
  camera: MapCameraState;
  timeSec: number;
  hoveredDistrictId: string | null;
  selectedDistrictId: string | null;
  hoveredPinId: string | null;
  selectedPinId: string | null;
  pins: BaystatePin[];
  playerPos: { x: number; y: number; label: string };
}

interface TrafficAgent {
  road: BaystateRoad;
  segLengths: number[];
  totalLength: number;
  t: number;
  speed: number;
  dir: 1 | -1;
  color: string;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export class BaystateMapRenderer {
  private districtBuildings = new Map<string, BuildingFootprint[]>();
  private trafficAgents: TrafficAgent[] = [];

  constructor() {
    for (const d of BAYSTATE_DISTRICTS) {
      this.districtBuildings.set(d.id, generateDistrictBuildings(d));
    }
    this.initTrafficAgents();
  }

  private initTrafficAgents(): void {
    let seed = 42083;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (const road of BAYSTATE_ROADS) {
      if (!road.hasTraffic || road.points.length < 2) continue;
      const segLengths: number[] = [];
      let totalLength = 0;
      for (let i = 0; i < road.points.length - 1; i++) {
        const len = Math.hypot(
          road.points[i + 1].x - road.points[i].x,
          road.points[i + 1].y - road.points[i].y,
        );
        segLengths.push(len);
        totalLength += len;
      }
      if (totalLength < 10) continue;

      const count = road.trafficCount ?? 5;
      for (let i = 0; i < count; i++) {
        const isSkyway = road.kind === 'skyway';
        this.trafficAgents.push({
          road,
          segLengths,
          totalLength,
          t: (i / count + rand() * 0.14) % 1,
          speed: (isSkyway ? 48 : 24 + rand() * 20) / totalLength,
          dir: i % 2 === 0 ? 1 : -1,
          color: isSkyway
            ? '#7dd3fc'
            : rand() < 0.25
              ? '#fbbf24'
              : rand() < 0.45
                ? '#f472b6'
                : '#38bdf8',
        });
      }
    }
  }

  /**
   * Computes pixels per world unit so zoom = 1.0 always frames all of Baystate City cleanly.
   */
  getBaseScale(viewW: number, viewH: number): number {
    const padX = Math.max(24, viewW * 0.04);
    const padY = Math.max(28, viewH * 0.06);
    const sx = (viewW - padX * 2) / MAP_WIDTH;
    const sy = (viewH - padY * 2) / MAP_HEIGHT;
    return Math.max(0.2, Math.min(sx, sy));
  }

  worldToScreen(
    wx: number,
    wy: number,
    camera: MapCameraState,
    viewW: number,
    viewH: number,
  ): MapVec2 {
    const scale = this.getBaseScale(viewW, viewH) * camera.zoom;
    return {
      x: viewW * 0.5 + (wx - camera.x) * scale,
      y: viewH * 0.5 + (wy - camera.y) * scale,
    };
  }

  screenToWorld(
    sx: number,
    sy: number,
    camera: MapCameraState,
    viewW: number,
    viewH: number,
  ): MapVec2 {
    const scale = this.getBaseScale(viewW, viewH) * camera.zoom;
    return {
      x: camera.x + (sx - viewW * 0.5) / scale,
      y: camera.y + (sy - viewH * 0.5) / scale,
    };
  }

  render(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    state: MapRenderState,
  ): void {
    const { camera, timeSec } = state;
    const scale = this.getBaseScale(viewW, viewH) * camera.zoom;
    const invScale = 1 / scale;

    // 1. Pitch-black holomap void + subtle deep midnight core gradient
    ctx.fillStyle = '#03050a';
    ctx.fillRect(0, 0, viewW, viewH);

    const bgGrad = ctx.createRadialGradient(
      viewW * 0.48,
      viewH * 0.5,
      viewW * 0.04,
      viewW * 0.48,
      viewH * 0.5,
      Math.max(viewW, viewH) * 0.72,
    );
    bgGrad.addColorStop(0, 'rgba(18, 28, 56, 0.24)');
    bgGrad.addColorStop(0.55, 'rgba(8, 12, 26, 0.14)');
    bgGrad.addColorStop(1, 'rgba(2, 3, 7, 0.0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(scale, scale);
    ctx.translate(-camera.x, -camera.y);

    // 2. Tactical coordinate grid (world space)
    this.drawCoordinateGrid(ctx, camera, viewW, viewH, scale);

    // 3. Offshore ocean bathymetry contour rings (Massachusetts Bay)
    this.drawOceanContours(ctx, invScale, timeSec);

    // 3b. Neighboring US States (muted grey out-of-bounds blocks) & Western MA Badlands
    this.drawNeighborStates(ctx, invScale);
    this.drawWastelandRegion(
      ctx,
      BADLANDS_REGION,
      invScale,
      state.hoveredDistrictId === BADLANDS_REGION.id,
      state.selectedDistrictId === BADLANDS_REGION.id,
    );

    // 4. Massachusetts megacity base landmass silhouette + Cape Cod Outlands tip
    this.drawLandmassSilhouette(ctx);
    this.drawWastelandRegion(
      ctx,
      CAPE_COD_OUTLANDS,
      invScale,
      state.hoveredDistrictId === CAPE_COD_OUTLANDS.id,
      state.selectedDistrictId === CAPE_COD_OUTLANDS.id,
    );

    // 5. District fills, semantic-zoom architectural wireframes & special landmarks
    const buildingAlpha = smoothstep(1.02, 2.05, camera.zoom);
    const fineDetailAlpha = smoothstep(1.65, 2.85, camera.zoom);

    for (const d of BAYSTATE_DISTRICTS) {
      if (d.id === 'corporate_centre') continue;
      this.drawDistrictLayer(
        ctx,
        d,
        invScale,
        buildingAlpha,
        fineDetailAlpha,
        state.hoveredDistrictId === d.id,
        state.selectedDistrictId === d.id,
      );
    }

    // Baystate Lake (inside Lake Park) & Charles River (through Old Boston)
    this.drawWaterFeatures(ctx, invScale, timeSec);

    // Corporate Centre sits cleanly as the golden circular concentric hub
    const corp = BAYSTATE_DISTRICTS.find((d) => d.id === 'corporate_centre');
    if (corp) {
      this.drawCorporateCentre(
        ctx,
        corp,
        invScale,
        buildingAlpha,
        timeSec,
        state.hoveredDistrictId === corp.id,
        state.selectedDistrictId === corp.id,
      );
    }

    // Iconic iridescent New Harbor Megatower arcology
    this.drawNewHarborMegatower(ctx, invScale, timeSec, camera.zoom);

    // 6. Major Highways, Elevated Skyway & 22nd Street Corridor
    this.drawRoads(ctx, invScale, camera.zoom, timeSec);

    // 7. Outer Massachusetts Megacity Perimeter Glow
    this.drawPerimeterOutline(ctx, invScale);

    // 8. Live City Telemetry: highway traffic light-dots & blinking maritime beacons
    this.drawLiveTraffic(ctx, invScale, timeSec);
    this.drawHarborBeacons(ctx, invScale, timeSec);

    // 9. Animated Dashed Travel Route Line (Current Location -> Hovered or Selected Pin)
    const activeTargetPin =
      state.pins.find((p) => p.id === state.selectedPinId) ??
      state.pins.find((p) => p.id === state.hoveredPinId) ??
      null;
    if (activeTargetPin) {
      this.drawTravelRouteArc(ctx, state.playerPos, activeTargetPin, invScale, timeSec);
    }

    ctx.restore();

    // 10. Crisp Screen-Space Typography (border callouts, district names, zoomed landmarks)
    this.drawBorderCallouts(ctx, camera, viewW, viewH);
    this.drawDistrictLabels(ctx, state, viewW, viewH);
    this.drawLandmarkLabels(ctx, camera, viewW, viewH);

    // 11. Interactive Pin Beacons & Current Location Chevron (screen-space crisp!)
    this.drawCurrentLocationMarker(ctx, state, viewW, viewH);
    for (const pin of state.pins) {
      this.drawPinBeacon(
        ctx,
        pin,
        state,
        viewW,
        viewH,
        pin.id === state.hoveredPinId,
        pin.id === state.selectedPinId,
      );
    }

    // 12. Subtle drifting holomap radar sweep shimmer
    this.drawHolomapSweep(ctx, viewW, viewH, timeSec);
  }

  private drawCoordinateGrid(
    ctx: CanvasRenderingContext2D,
    camera: MapCameraState,
    viewW: number,
    viewH: number,
    scale: number,
  ): void {
    const invScale = 1 / scale;
    const halfW = (viewW * 0.5) * invScale;
    const halfH = (viewH * 0.5) * invScale;
    const minX = Math.floor((camera.x - halfW) / 120) * 120;
    const maxX = Math.ceil((camera.x + halfW) / 120) * 120;
    const minY = Math.floor((camera.y - halfH) / 120) * 120;
    const maxY = Math.ceil((camera.y + halfH) / 120) * 120;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.lineWidth = Math.max(0.6, invScale);
    ctx.beginPath();
    for (let x = minX; x <= maxX; x += 120) {
      ctx.moveTo(x, minY);
      ctx.lineTo(x, maxY);
    }
    for (let y = minY; y <= maxY; y += 120) {
      ctx.moveTo(minX, y);
      ctx.lineTo(maxX, y);
    }
    ctx.stroke();

    // Subtle fine sub-grid fades in when zoomed close
    const subAlpha = smoothstep(1.7, 3.0, camera.zoom) * 0.04;
    if (subAlpha > 0.004) {
      ctx.strokeStyle = `rgba(168, 85, 247, ${subAlpha.toFixed(3)})`;
      ctx.beginPath();
      for (let x = minX; x <= maxX; x += 30) {
        if (x % 120 === 0) continue;
        ctx.moveTo(x, minY);
        ctx.lineTo(x, maxY);
      }
      for (let y = minY; y <= maxY; y += 30) {
        if (y % 120 === 0) continue;
        ctx.moveTo(minX, y);
        ctx.lineTo(maxX, y);
      }
      ctx.stroke();
    }

    // Tiny crosshair ticks at major intersections
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    const tick = 4 * invScale;
    ctx.beginPath();
    for (let x = minX; x <= maxX; x += 120) {
      for (let y = minY; y <= maxY; y += 120) {
        ctx.moveTo(x - tick, y);
        ctx.lineTo(x + tick, y);
        ctx.moveTo(x, y - tick);
        ctx.lineTo(x, y + tick);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawOceanContours(
    ctx: CanvasRenderingContext2D,
    invScale: number,
    timeSec: number,
  ): void {
    ctx.save();
    OCEAN_CONTOUR_LINES.forEach((pts, idx) => {
      const pulse = 0.08 + 0.03 * Math.sin(timeSec * 0.8 - idx * 1.1);
      ctx.strokeStyle = `rgba(34, 211, 238, ${(pulse * (1 - idx * 0.22)).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, 1.1 * invScale);
      ctx.setLineDash(idx === 2 ? [8 * invScale, 10 * invScale] : []);
      this.tracePolyline(ctx, pts, false);
      ctx.stroke();
    });
    ctx.restore();
  }

  private drawNeighborStates(
    ctx: CanvasRenderingContext2D,
    invScale: number,
  ): void {
    ctx.save();
    for (const region of NEIGHBOR_STATES) {
      // Muted dark grey out-of-bounds landmass fill
      this.tracePolyline(ctx, region.polygon, true);
      ctx.fillStyle = 'rgba(28, 33, 46, 0.42)';
      ctx.fill();

      // Subtle diagonal out-of-bounds video-game map hatch inside state block (clamped to visible world bounds)
      ctx.save();
      this.tracePolyline(ctx, region.polygon, true);
      ctx.clip();
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of region.polygon) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      minX = Math.max(-1800, minX);
      maxX = Math.min(2000, maxX);
      minY = Math.max(-1000, minY);
      maxY = Math.min(1800, maxY);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
      ctx.lineWidth = Math.max(0.7, 1.0 * invScale);
      const step = 36;
      const span = maxY - minY;
      ctx.beginPath();
      for (let x = minX - span; x <= maxX + span; x += step) {
        ctx.moveTo(x, minY);
        ctx.lineTo(x + span, maxY);
      }
      ctx.stroke();
      ctx.restore();

      // Subtle muted dashed state border outline
      ctx.save();
      this.tracePolyline(ctx, region.polygon, true);
      ctx.setLineDash([8 * invScale, 6 * invScale]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.25 * invScale;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawWastelandRegion(
    ctx: CanvasRenderingContext2D,
    region: BadlandsRegionDef,
    invScale: number,
    isHovered: boolean,
    isSelected: boolean,
  ): void {
    const active = isHovered || isSelected;
    ctx.save();

    // Desolate dusty wasteland wash covering rural/flooded Massachusetts outside the megacity core
    this.tracePolyline(ctx, region.polygon, true);
    ctx.fillStyle = active ? 'rgba(86, 52, 34, 0.28)' : 'rgba(52, 34, 24, 0.19)';
    ctx.fill();

    // Sparse faint wasteland elevation contour loops (empty hills/dunes, zero city grid)
    ctx.save();
    this.tracePolyline(ctx, region.polygon, true);
    ctx.clip();
    ctx.strokeStyle = active
      ? 'rgba(217, 152, 108, 0.28)'
      : 'rgba(194, 132, 90, 0.16)';
    ctx.lineWidth = 1.05 * invScale;
    for (const loop of region.contourLoops) {
      this.tracePolyline(ctx, loop, true);
      ctx.stroke();
    }

    // Lonely dashed wasteland highway cutting through the outskirts
    ctx.strokeStyle = 'rgba(194, 132, 90, 0.42)';
    ctx.lineWidth = 1.9 * invScale;
    ctx.setLineDash([12 * invScale, 8 * invScale]);
    this.tracePolyline(ctx, region.highwayPoints, false);
    ctx.stroke();
    ctx.restore();

    // Dusty rust-amber outer perimeter border
    this.tracePolyline(ctx, region.polygon, true);
    ctx.strokeStyle = active
      ? 'rgba(234, 179, 132, 0.85)'
      : 'rgba(194, 132, 90, 0.46)';
    ctx.lineWidth = (active ? 2.1 : 1.45) * invScale;
    if (active) {
      ctx.shadowColor = '#c2845a';
      ctx.shadowBlur = 14;
    }
    ctx.stroke();

    // Optional offshore islands (Martha's Vineyard & Nantucket remnants off Cape Cod)
    if (region.islands) {
      ctx.shadowBlur = 0;
      for (const island of region.islands) {
        this.tracePolyline(ctx, island, true);
        ctx.fillStyle = active ? 'rgba(86, 52, 34, 0.26)' : 'rgba(42, 28, 22, 0.22)';
        ctx.fill();
        ctx.strokeStyle = active
          ? 'rgba(234, 179, 132, 0.8)'
          : 'rgba(194, 132, 90, 0.48)';
        ctx.lineWidth = 1.25 * invScale;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawLandmassSilhouette(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    this.tracePolyline(ctx, BAYSTATE_PERIMETER_POLY, true);
    ctx.fillStyle = '#050812';
    ctx.fill();
    ctx.restore();
  }

  private drawDistrictLayer(
    ctx: CanvasRenderingContext2D,
    district: BaystateDistrict,
    invScale: number,
    buildingAlpha: number,
    fineDetailAlpha: number,
    isHovered: boolean,
    isSelected: boolean,
  ): void {
    const active = isHovered || isSelected;
    ctx.save();

    // Subtle dark-tinted interior wash (brightens smoothly on hover/selection)
    this.tracePolyline(ctx, district.polygon, true);
    ctx.fillStyle = hexToRgba(
      district.color,
      isSelected ? 0.16 : isHovered ? 0.11 : 0.028,
    );
    ctx.fill();

    // Semantic-zoom procedural building wireframes clipped cleanly inside district polygon
    if (buildingAlpha > 0.02) {
      ctx.save();
      this.tracePolyline(ctx, district.polygon, true);
      ctx.clip();

      const buildings = this.districtBuildings.get(district.id) ?? [];
      const baseAlpha = buildingAlpha * (active ? 0.52 : 0.28);
      ctx.strokeStyle = hexToRgba(district.color, baseAlpha);
      ctx.fillStyle = hexToRgba(district.color, baseAlpha * 0.16);
      ctx.lineWidth = Math.max(0.55, 0.85 * invScale);

      for (const b of buildings) {
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.angle) ctx.rotate(b.angle);
        ctx.fillRect(-b.w * 0.5, -b.h * 0.5, b.w, b.h);
        ctx.strokeRect(-b.w * 0.5, -b.h * 0.5, b.w, b.h);

        // Tall skyscraper concentric inner rooftop core visible at deeper zoom
        if (b.tall && fineDetailAlpha > 0.05) {
          ctx.strokeStyle = hexToRgba(district.color, baseAlpha * 1.15 * fineDetailAlpha);
          ctx.strokeRect(-b.w * 0.26, -b.h * 0.26, b.w * 0.52, b.h * 0.52);
          ctx.strokeStyle = hexToRgba(district.color, baseAlpha);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Crisp colored neon district border outline
    this.tracePolyline(ctx, district.polygon, true);
    ctx.strokeStyle = hexToRgba(district.color, isSelected ? 0.98 : isHovered ? 0.88 : 0.52);
    ctx.lineWidth = (isSelected ? 2.6 : isHovered ? 2.1 : 1.25) * invScale;
    if (active) {
      ctx.shadowColor = district.color;
      ctx.shadowBlur = isSelected ? 18 : 12;
    }
    ctx.stroke();

    ctx.restore();
  }

  private drawWaterFeatures(
    ctx: CanvasRenderingContext2D,
    invScale: number,
    timeSec: number,
  ): void {
    ctx.save();

    // Baystate Lake inside Lake Park
    this.tracePolyline(ctx, BAYSTATE_LAKE_POLY, true);
    ctx.fillStyle = 'rgba(14, 116, 144, 0.26)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.4 * invScale;
    ctx.stroke();

    // Lake Island
    this.tracePolyline(ctx, BAYSTATE_LAKE_ISLAND_POLY, true);
    ctx.fillStyle = '#07141d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.75)';
    ctx.lineWidth = 1.1 * invScale;
    ctx.stroke();

    // Charles River winding through Old Boston out to Massachusetts Bay
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.tracePolyline(ctx, CHARLES_RIVER_PATH, false);
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.24)';
    ctx.lineWidth = 11;
    ctx.stroke();

    this.tracePolyline(ctx, CHARLES_RIVER_PATH, false);
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.62 + 0.12 * Math.sin(timeSec * 1.4)).toFixed(2)})`;
    ctx.lineWidth = 2.0 * invScale;
    ctx.stroke();

    ctx.restore();
  }

  private drawCorporateCentre(
    ctx: CanvasRenderingContext2D,
    district: BaystateDistrict,
    invScale: number,
    buildingAlpha: number,
    timeSec: number,
    isHovered: boolean,
    isSelected: boolean,
  ): void {
    const { x: cx, y: cy, outerRadius: r } = CORPORATE_CENTRE_ORIGIN;
    const active = isHovered || isSelected;

    ctx.save();

    // Golden warm atmospheric core wash
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
    grad.addColorStop(0, active ? 'rgba(251, 191, 36, 0.26)' : 'rgba(245, 158, 11, 0.15)');
    grad.addColorStop(0.58, active ? 'rgba(245, 158, 11, 0.11)' : 'rgba(245, 158, 11, 0.05)');
    grad.addColorStop(1, 'rgba(5, 8, 18, 0.94)');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Concentric golden ring boulevards
    const rings = [r, r * 0.66, r * 0.3];
    rings.forEach((rad, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(
        '#f59e0b',
        i === 0 ? (active ? 0.98 : 0.78) : 0.45,
      );
      ctx.lineWidth = (i === 0 ? (active ? 2.8 : 1.9) : 1.2) * invScale;
      if (i === 0 && active) {
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
    });

    // 6 Radial corporate spokes
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
    ctx.lineWidth = 1.15 * invScale;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r * 0.3), cy + Math.sin(a) * (r * 0.3));
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }

    // Concentric tower wireframes on zoom
    if (buildingAlpha > 0.02) {
      const buildings = this.districtBuildings.get(district.id) ?? [];
      ctx.strokeStyle = hexToRgba('#fbbf24', buildingAlpha * (active ? 0.68 : 0.42));
      ctx.fillStyle = hexToRgba('#f59e0b', buildingAlpha * 0.12);
      ctx.lineWidth = Math.max(0.6, 0.95 * invScale);
      for (const b of buildings) {
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.angle) ctx.rotate(b.angle);
        ctx.fillRect(-b.w * 0.5, -b.h * 0.5, b.w, b.h);
        ctx.strokeRect(-b.w * 0.5, -b.h * 0.5, b.w, b.h);
        ctx.restore();
      }
    }

    // Central NanoDigital HQ octagonal spire & subtle rotating holo-ring
    const spireR = 20;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = cx + Math.cos(a) * spireR;
      const py = cy + Math.sin(a) * spireR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6 * invScale;
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 10;
    ctx.stroke();

    // Rotating tactical inner ring around NanoDigital HQ
    ctx.shadowBlur = 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 0.35);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 1.1 * invScale;
    ctx.setLineDash([7 * invScale, 6 * invScale]);
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /**
   * Renders the New Harbor Megatower — a glittering self-contained arcology city-within-a-city
   * with iconic iridescent rainbow/neon concentric tiers inspired directly by story/baystatecity.png.
   */
  private drawNewHarborMegatower(
    ctx: CanvasRenderingContext2D,
    invScale: number,
    timeSec: number,
    zoom: number,
  ): void {
    const { x: cx, y: cy, radius: r } = NEW_HARBOR_MEGATOWER_ORIGIN;
    ctx.save();

    // Soft prismatic radial aura
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 1.18);
    grad.addColorStop(0, 'rgba(236, 72, 153, 0.34)');
    grad.addColorStop(0.35, 'rgba(168, 85, 247, 0.24)');
    grad.addColorStop(0.68, 'rgba(34, 211, 238, 0.16)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Iridescent concentric tier outlines (cyan -> magenta -> violet -> gold)
    const tiers = [
      { rad: r, color: '#38bdf8', width: 1.8 },
      { rad: r * 0.78, color: '#a855f7', width: 1.5 },
      { rad: r * 0.55, color: '#ec4899', width: 1.4 },
      { rad: r * 0.33, color: '#fbbf24', width: 1.3 },
      { rad: r * 0.15, color: '#00f0ff', width: 1.3 },
    ];

    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      ctx.beginPath();
      ctx.arc(cx, cy, t.rad, 0, Math.PI * 2);
      ctx.strokeStyle = t.color;
      ctx.lineWidth = t.width * invScale;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = i === 0 ? 12 : 7;
      ctx.stroke();
    }

    // Rotating arcology sector arcs & radial sky-bridges
    ctx.shadowBlur = 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-timeSec * 0.22);
    const bridgeCount = zoom > 1.5 ? 12 : 6;
    ctx.strokeStyle = 'rgba(240, 171, 252, 0.32)';
    ctx.lineWidth = 0.9 * invScale;
    for (let i = 0; i < bridgeCount; i++) {
      const a = (i / bridgeCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r * 0.16), Math.sin(a) * (r * 0.16));
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  private drawRoads(
    ctx: CanvasRenderingContext2D,
    invScale: number,
    zoom: number,
    timeSec: number,
  ): void {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const streetAlpha = smoothstep(0.9, 1.8, zoom);

    for (const road of BAYSTATE_ROADS) {
      if (road.kind === 'street' && streetAlpha < 0.04) continue;

      const alpha =
        road.kind === 'skyway'
          ? 0.92
          : road.kind === 'highway'
            ? 0.8
            : road.kind === 'arterial'
              ? 0.56
              : 0.42 * streetAlpha;

      // Subtle dark road bed underneath for clean contrast over wireframe buildings
      this.tracePolyline(ctx, road.points, false);
      ctx.strokeStyle = 'rgba(3, 5, 10, 0.85)';
      ctx.lineWidth = Math.max(road.width * 1.4, (road.width + 2.4) * invScale);
      ctx.stroke();

      // Glowing neon road vector
      this.tracePolyline(ctx, road.points, false);
      ctx.strokeStyle = hexToRgba(road.color, alpha);
      ctx.lineWidth = Math.max(road.width * 0.55, road.width * 0.85 * invScale);
      if (road.kind === 'skyway') {
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 10;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.stroke();

      // Elevated Skyway animated energy rail dashes
      if (road.kind === 'skyway') {
        ctx.shadowBlur = 0;
        ctx.save();
        ctx.setLineDash([10 * invScale, 12 * invScale]);
        ctx.lineDashOffset = -timeSec * 28 * invScale;
        this.tracePolyline(ctx, road.points, false);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.lineWidth = 1.15 * invScale;
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawPerimeterOutline(ctx: CanvasRenderingContext2D, invScale: number): void {
    ctx.save();
    this.tracePolyline(ctx, BAYSTATE_PERIMETER_POLY, true);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.lineWidth = 2.1 * invScale;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();
  }

  private drawLiveTraffic(
    ctx: CanvasRenderingContext2D,
    invScale: number,
    timeSec: number,
  ): void {
    ctx.save();
    const dotR = Math.max(1.5, 2.3 * invScale);

    for (const agent of this.trafficAgents) {
      const progress = ((agent.t + timeSec * agent.speed * agent.dir) % 1 + 1) % 1;
      const pos = this.samplePolyline(agent.road.points, agent.segLengths, agent.totalLength, progress);
      const tailProgress = ((progress - 0.014 * agent.dir) % 1 + 1) % 1;
      const tail = this.samplePolyline(
        agent.road.points,
        agent.segLengths,
        agent.totalLength,
        tailProgress,
      );

      // Tiny light tail
      ctx.strokeStyle = hexToRgba(agent.color, 0.45);
      ctx.lineWidth = Math.max(1.1, 1.5 * invScale);
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();

      // Glowing vehicle core dot
      ctx.fillStyle = agent.color;
      ctx.shadowColor = agent.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawHarborBeacons(
    ctx: CanvasRenderingContext2D,
    invScale: number,
    timeSec: number,
  ): void {
    ctx.save();
    for (const b of BAYSTATE_HARBOR_BEACONS) {
      const wave = 0.5 + 0.5 * Math.sin((timeSec / b.periodSec) * Math.PI * 2 + b.phase);
      const blink = Math.pow(wave, 3);

      // Expanding maritime radar pulse ring
      const ringR = (3 + wave * 11) * invScale;
      ctx.strokeStyle = hexToRgba(b.color, (1 - wave) * 0.55);
      ctx.lineWidth = 1.1 * invScale;
      ctx.beginPath();
      ctx.arc(b.x, b.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Blinking beacon LED
      ctx.fillStyle = hexToRgba(b.color, 0.35 + blink * 0.65);
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 8 * blink;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.6 * invScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTravelRouteArc(
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: BaystatePin,
    invScale: number,
    timeSec: number,
  ): void {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    if (dist < 18) return;

    const midX = (from.x + to.x) * 0.5;
    const midY = (from.y + to.y) * 0.5;
    const nx = -(to.y - from.y) / dist;
    const ny = (to.x - from.x) / dist;
    const arcLift = Math.min(85, dist * 0.16);
    const ctrlX = midX + nx * arcLift;
    const ctrlY = midY + ny * arcLift;

    const routeColor =
      to.type === 'bunker' ? '#33ff88' : to.type === 'side_gig' ? '#fbbf24' : '#00f0ff';

    ctx.save();
    // Soft glow arc
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, to.x, to.y);
    ctx.strokeStyle = hexToRgba(routeColor, 0.25);
    ctx.lineWidth = 4.5 * invScale;
    ctx.stroke();

    // Animated dashed travel vector
    ctx.setLineDash([10 * invScale, 7 * invScale]);
    ctx.lineDashOffset = -timeSec * 36 * invScale;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, to.x, to.y);
    ctx.strokeStyle = routeColor;
    ctx.lineWidth = 2.0 * invScale;
    ctx.shadowColor = routeColor;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
  }

  private drawBorderCallouts(
    ctx: CanvasRenderingContext2D,
    camera: MapCameraState,
    viewW: number,
    viewH: number,
  ): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Muted out-of-bounds neighboring US State labels
    const stateFontSize = Math.max(10, Math.min(18, 12.5 * Math.pow(camera.zoom, 0.35)));
    for (const region of NEIGHBOR_STATES) {
      const pt = this.worldToScreen(region.labelPos.x, region.labelPos.y, camera, viewW, viewH);
      if (pt.x < -140 || pt.x > viewW + 140 || pt.y < -60 || pt.y > viewH + 60) continue;

      ctx.font = `bold ${stateFontSize.toFixed(1)}px "Courier New", monospace`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(3, 5, 10, 0.82)';
      ctx.strokeText(region.name, pt.x, pt.y);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.46)';
      ctx.fillText(region.name, pt.x, pt.y);

      ctx.font = `bold ${Math.max(8, stateFontSize * 0.62).toFixed(1)}px "Courier New", monospace`;
      ctx.fillStyle = 'rgba(100, 116, 139, 0.38)';
      ctx.fillText('[OUT OF SECTOR]', pt.x, pt.y + stateFontSize * 1.05);
    }

    // Desolate Western Massachusetts Badlands label
    const badCenter = this.worldToScreen(
      BADLANDS_REGION.labelPos.x,
      BADLANDS_REGION.labelPos.y,
      camera,
      viewW,
      viewH,
    );
    if (badCenter.x > -180 && badCenter.x < viewW + 180 && badCenter.y > -80 && badCenter.y < viewH + 80) {
      const bSize = Math.max(11, Math.min(20, 14 * Math.pow(camera.zoom, 0.38)));
      ctx.font = `bold ${bSize.toFixed(1)}px "Courier New", monospace`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(3, 5, 10, 0.88)';
      ctx.strokeText('THE BADLANDS', badCenter.x, badCenter.y);
      ctx.fillStyle = 'rgba(217, 152, 108, 0.78)';
      ctx.fillText('THE BADLANDS', badCenter.x, badCenter.y);

      if (camera.zoom >= 0.72) {
        ctx.font = `bold ${Math.max(7.5, bSize * 0.56).toFixed(1)}px "Courier New", monospace`;
        ctx.fillStyle = 'rgba(194, 132, 90, 0.52)';
        ctx.fillText('WESTERN MASSACHUSETTS // THE WASTES', badCenter.x, badCenter.y + bSize * 1.08);
      }
    }

    // Cape Cod Outlands subtle peninsula label
    const capePt = this.worldToScreen(
      CAPE_COD_OUTLANDS.labelPos.x,
      CAPE_COD_OUTLANDS.labelPos.y,
      camera,
      viewW,
      viewH,
    );
    if (capePt.x > -160 && capePt.x < viewW + 160 && capePt.y > -60 && capePt.y < viewH + 60) {
      const cSize = Math.max(8, Math.min(16, 11 * Math.pow(camera.zoom, 0.38)));
      ctx.font = `bold ${cSize.toFixed(1)}px "Courier New", monospace`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(3, 5, 10, 0.9)';
      ctx.strokeText('CAPE COD OUTLANDS', capePt.x, capePt.y);
      ctx.fillStyle = 'rgba(217, 152, 108, 0.78)';
      ctx.fillText('CAPE COD OUTLANDS', capePt.x, capePt.y);
    }

    // Subtle westbound Badlands highway indicator just above the western city wall
    const badGate = this.worldToScreen(118, 154, camera, viewW, viewH);
    const gateFont = Math.max(9.5, Math.min(15, 11.2 * Math.pow(camera.zoom, 0.4)));
    ctx.font = `bold ${gateFont.toFixed(1)}px "Courier New", monospace`;
    ctx.fillStyle = 'rgba(217, 152, 108, 0.82)';
    ctx.shadowColor = '#c2845a';
    ctx.shadowBlur = 6;
    ctx.fillText('← TO BADLANDS', badGate.x, badGate.y);

    // Ocean label & Baystate City megacity watermark in open Massachusetts Bay
    const bayPt = this.worldToScreen(1392, 475, camera, viewW, viewH);
    ctx.shadowBlur = 0;
    ctx.font = `bold ${Math.max(9, Math.min(15, 11 * Math.pow(camera.zoom, 0.4))).toFixed(1)}px "Courier New", monospace`;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.fillText('MASSACHUSETTS BAY', bayPt.x, bayPt.y);

    const titlePt = this.worldToScreen(1392, 548, camera, viewW, viewH);
    const titleSize = Math.max(11, Math.min(26, 15.5 * Math.pow(camera.zoom, 0.48)));
    ctx.font = `700 ${titleSize.toFixed(1)}px "Ethnocentric", "Courier New", monospace`;
    ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.fillText('BAYSTATE CITY', titlePt.x, titlePt.y);

    ctx.shadowBlur = 0;
    ctx.font = `bold ${Math.max(7.5, titleSize * 0.48).toFixed(1)}px "Courier New", monospace`;
    ctx.fillStyle = 'rgba(168, 85, 247, 0.72)';
    ctx.fillText("WORLD'S FIRST MEGACITY", titlePt.x, titlePt.y + titleSize * 1.0);

    ctx.restore();
  }

  private drawDistrictLabels(
    ctx: CanvasRenderingContext2D,
    state: MapRenderState,
    viewW: number,
    viewH: number,
  ): void {
    const { camera } = state;
    // Slightly soften giant district labels when zoomed deep into street landmarks
    const baseOpacity = 1 - smoothstep(2.4, 4.2, camera.zoom) * 0.45;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const d of BAYSTATE_DISTRICTS) {
      const pt = this.worldToScreen(d.labelPos.x, d.labelPos.y, camera, viewW, viewH);
      if (pt.x < -120 || pt.x > viewW + 120 || pt.y < -60 || pt.y > viewH + 60) continue;

      const isActive = state.hoveredDistrictId === d.id || state.selectedDistrictId === d.id;
      const isMajor =
        d.id === 'corporate_centre' ||
        d.id === 'little_china' ||
        d.id === 'medical_center' ||
        d.id === 'new_harbor';
      const fontSize = Math.max(
        6.5,
        Math.min(17, (isMajor ? 11.8 : 10.2) * Math.pow(camera.zoom, camera.zoom < 0.85 ? 0.75 : 0.35)),
      );

      ctx.save();
      ctx.translate(pt.x, pt.y);
      if (d.labelAngle) ctx.rotate(d.labelAngle);

      ctx.font = `bold ${fontSize.toFixed(1)}px "Courier New", monospace`;
      const label = d.shortLabel ?? d.name;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(3, 5, 10, 0.9)';
      ctx.strokeText(label, 0, 0);

      ctx.fillStyle = isActive ? '#ffffff' : hexToRgba(d.color, Math.min(1, baseOpacity + 0.12));
      if (isActive) {
        ctx.shadowColor = d.color;
        ctx.shadowBlur = 10;
      }
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawLandmarkLabels(
    ctx: CanvasRenderingContext2D,
    camera: MapCameraState,
    viewW: number,
    viewH: number,
  ): void {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (const lm of BAYSTATE_LANDMARKS) {
      const alpha = smoothstep(lm.minZoom - 0.25, lm.minZoom + 0.4, camera.zoom);
      if (alpha < 0.03) continue;

      const pt = this.worldToScreen(lm.x, lm.y, camera, viewW, viewH);
      if (pt.x < -100 || pt.x > viewW + 100 || pt.y < -40 || pt.y > viewH + 40) continue;

      // Tiny crisp diamond landmark pip
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = hexToRgba(lm.color, alpha * 0.92);
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();

      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.lineWidth = 3;
      ctx.strokeStyle = `rgba(3, 5, 10, ${(alpha * 0.92).toFixed(2)})`;
      ctx.strokeText(lm.name, pt.x + 8, pt.y);
      ctx.fillStyle = hexToRgba(lm.color, alpha * 0.95);
      ctx.fillText(lm.name, pt.x + 8, pt.y);
    }

    ctx.restore();
  }

  private drawCurrentLocationMarker(
    ctx: CanvasRenderingContext2D,
    state: MapRenderState,
    viewW: number,
    viewH: number,
  ): void {
    const pt = this.worldToScreen(
      state.playerPos.x,
      state.playerPos.y,
      state.camera,
      viewW,
      viewH,
    );
    const pulse = (state.timeSec * 0.85) % 1;

    ctx.save();
    ctx.translate(pt.x, pt.y);

    // Expanding locator ring
    ctx.strokeStyle = `rgba(0, 240, 255, ${((1 - pulse) * 0.65).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 8 + pulse * 18, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp white/cyan tactical chevron
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, 6);
    ctx.lineTo(0, 2);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(3, 5, 10, 0.95)';
    ctx.strokeText('YOU', 0, 17);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('YOU', 0, 17);

    ctx.restore();
  }

  private drawPinBeacon(
    ctx: CanvasRenderingContext2D,
    pin: BaystatePin,
    state: MapRenderState,
    viewW: number,
    viewH: number,
    isHovered: boolean,
    isSelected: boolean,
  ): void {
    const pt = this.worldToScreen(pin.x, pin.y, state.camera, viewW, viewH);
    const pulse = (state.timeSec * 0.72 + (pin.type === 'bunker' ? 0.35 : 0)) % 1;
    const active = isHovered || isSelected;
    const scaleBoost = active ? 1.22 : 1.0;

    const mainColor =
      pin.type === 'bunker'
        ? '#33ff88'
        : pin.type === 'side_gig'
          ? '#fbbf24'
          : '#00f0ff';
    const accentColor =
      pin.type === 'bunker'
        ? '#fbbf24'
        : pin.type === 'side_gig'
          ? '#f97316'
          : '#e879f9';

    ctx.save();
    ctx.translate(pt.x, pt.y);

    // Expanding sonar ring
    ctx.strokeStyle = hexToRgba(mainColor, (1 - pulse) * (active ? 0.85 : 0.6));
    ctx.lineWidth = active ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, (10 + pulse * 22) * scaleBoost, 0, Math.PI * 2);
    ctx.stroke();

    // Dark backing halo for crystal clarity over bright city grids
    ctx.fillStyle = 'rgba(3, 5, 12, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 12 * scaleBoost, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = mainColor;
    ctx.shadowBlur = active ? 18 : 11;

    if (pin.type === 'bunker') {
      // Safehouse Shield / Hexagon icon for The Bunker
      const r = 10.5 * scaleBoost;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = hexToRgba(mainColor, active ? 0.34 : 0.22);
      ctx.fill();
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Inner bunker roof glyph
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-5 * scaleBoost, 1 * scaleBoost);
      ctx.lineTo(0, -4.5 * scaleBoost);
      ctx.lineTo(5 * scaleBoost, 1 * scaleBoost);
      ctx.moveTo(-3.5 * scaleBoost, 1 * scaleBoost);
      ctx.lineTo(-3.5 * scaleBoost, 5 * scaleBoost);
      ctx.lineTo(3.5 * scaleBoost, 5 * scaleBoost);
      ctx.lineTo(3.5 * scaleBoost, 1 * scaleBoost);
      ctx.stroke();
    } else if (pin.type === 'side_gig') {
      // Amber Hexagon beacon for Side Gig
      const r = 10 * scaleBoost;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = hexToRgba(mainColor, active ? 0.35 : 0.22);
      ctx.fill();
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(0, 0, 3 * scaleBoost, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Double-diamond Main Mission beacon
      const r = 11 * scaleBoost;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(accentColor, active ? 0.34 : 0.22);
      ctx.fill();
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      const ir = 4.5 * scaleBoost;
      ctx.beginPath();
      ctx.moveTo(0, -ir);
      ctx.lineTo(ir, 0);
      ctx.lineTo(0, ir);
      ctx.lineTo(-ir, 0);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    // Compact pin tag directly above beacon
    ctx.shadowBlur = 0;
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const tagY = -15 * scaleBoost;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(3, 5, 10, 0.96)';
    ctx.strokeText(pin.title, 0, tagY);
    ctx.fillStyle = active ? '#ffffff' : mainColor;
    ctx.fillText(pin.title, 0, tagY);

    // Subtle pulsing "NEW CHAT" pill badge on The Bunker when crew/Hades have unread dialogue
    if (pin.type === 'bunker' && pin.hasNewDialogue) {
      const badgeAlpha = 0.72 + 0.28 * Math.sin(state.timeSec * 4.2);
      const bx = 0;
      const by = 18 * scaleBoost;
      const bw = 64;
      const bh = 14;
      ctx.fillStyle = `rgba(12, 24, 18, ${(badgeAlpha * 0.95).toFixed(2)})`;
      ctx.strokeStyle = hexToRgba(accentColor, badgeAlpha);
      ctx.lineWidth = 1.2;
      ctx.fillRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
      ctx.strokeRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);

      ctx.font = 'bold 8.5px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = accentColor;
      ctx.fillText('● NEW CHAT', bx, by + 0.5);
    }

    ctx.restore();
  }

  private drawHolomapSweep(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    timeSec: number,
  ): void {
    const sweepY = ((timeSec * 46) % (viewH + 160)) - 80;
    const grad = ctx.createLinearGradient(0, sweepY - 50, 0, sweepY + 12);
    grad.addColorStop(0, 'rgba(0, 240, 255, 0)');
    grad.addColorStop(0.85, 'rgba(0, 240, 255, 0.035)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0.06)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, sweepY - 50, viewW, 62);
  }

  private tracePolyline(
    ctx: CanvasRenderingContext2D,
    pts: readonly MapVec2[],
    close: boolean,
  ): void {
    if (pts.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    if (close) ctx.closePath();
  }

  private samplePolyline(
    pts: readonly MapVec2[],
    segLengths: readonly number[],
    totalLength: number,
    t: number,
  ): MapVec2 {
    let target = Math.max(0, Math.min(1, t)) * totalLength;
    for (let i = 0; i < segLengths.length; i++) {
      const seg = segLengths[i];
      if (target <= seg || i === segLengths.length - 1) {
        const local = seg > 0 ? Math.max(0, Math.min(1, target / seg)) : 0;
        return {
          x: pts[i].x + (pts[i + 1].x - pts[i].x) * local,
          y: pts[i].y + (pts[i + 1].y - pts[i].y) * local,
        };
      }
      target -= seg;
    }
    return pts[pts.length - 1];
  }
}
