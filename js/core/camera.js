import { ISLAND_SPOTS, WORLD_H, WORLD_W } from '../map/zones.js';

export function createCamera() {
  const cam = {
    x: ISLAND_SPOTS.plaza.wx,
    y: ISLAND_SPOTS.plaza.wy,
    targetX: ISLAND_SPOTS.plaza.wx,
    targetY: ISLAND_SPOTS.plaza.wy,
    zoom: 0.92,
    targetZoom: 0.92,
    minZoom: 0.52,
    maxZoom: 1.65,
    followSelected: false,
    viewW: 1280,
    viewH: 720
  };

  function setViewport(w, h) {
    cam.viewW = Math.max(1, w);
    cam.viewH = Math.max(1, h);
    clampTarget();
  }

  function clampTarget() {
    const halfW = (cam.viewW * 0.5) / cam.targetZoom;
    const halfH = (cam.viewH * 0.5) / cam.targetZoom;
    const minX = Math.min(WORLD_W * 0.5, Math.max(180, halfW * 0.75));
    const maxX = Math.max(WORLD_W * 0.5, WORLD_W - minX);
    const minY = Math.min(WORLD_H * 0.5, Math.max(140, halfH * 0.75));
    const maxY = Math.max(WORLD_H * 0.5, WORLD_H - minY);
    cam.targetX = Math.max(minX, Math.min(maxX, cam.targetX));
    cam.targetY = Math.max(minY, Math.min(maxY, cam.targetY));
  }

  function panByScreenDelta(dx, dy) {
    cam.followSelected = false;
    cam.targetX -= dx / cam.zoom;
    cam.targetY -= dy / cam.zoom;
    clampTarget();
  }

  function focusOn(wx, wy, snap = false) {
    cam.targetX = wx;
    cam.targetY = wy;
    clampTarget();
    if (snap) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
    }
  }

  function zoomAt(factor, screenX, screenY) {
    const before = screenToWorld(screenX, screenY);
    cam.targetZoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.targetZoom * factor));
    // Gently pull target toward cursor position
    const nextZoom = cam.targetZoom;
    cam.targetX = before.wx - (screenX - cam.viewW * 0.5) / nextZoom;
    cam.targetY = before.wy - (screenY - cam.viewH * 0.5) / nextZoom;
    clampTarget();
  }

  function zoomBy(factor) {
    zoomAt(factor, cam.viewW * 0.5, cam.viewH * 0.5);
  }

  function update(dt, followPet) {
    if (cam.followSelected && followPet) {
      cam.targetX = followPet.runtime.x;
      cam.targetY = followPet.runtime.y;
      clampTarget();
    }
    const alpha = 1 - Math.exp(-10 * dt);
    cam.x += (cam.targetX - cam.x) * alpha;
    cam.y += (cam.targetY - cam.y) * alpha;
    cam.zoom += (cam.targetZoom - cam.zoom) * alpha;
  }

  function screenToWorld(sx, sy) {
    return {
      wx: (sx - cam.viewW * 0.5) / cam.zoom + cam.x,
      wy: (sy - cam.viewH * 0.5) / cam.zoom + cam.y
    };
  }

  function worldToScreen(wx, wy) {
    return {
      sx: (wx - cam.x) * cam.zoom + cam.viewW * 0.5,
      sy: (wy - cam.y) * cam.zoom + cam.viewH * 0.5
    };
  }

  return {
    state: cam,
    setViewport,
    panByScreenDelta,
    focusOn,
    zoomAt,
    zoomBy,
    update,
    screenToWorld,
    worldToScreen
  };
}