let manifestCache = null;
const imageCache = new Map();

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadManifestAssets() {
  try {
    const res = await fetch('./assets/manifest.json');
    if (!res.ok) return null;
    manifestCache = await res.json();
  } catch {
    manifestCache = null;
    return null;
  }

  const slots = [
    ['world.baseMap', manifestCache?.world?.baseMap],
    ['world.foregroundCanopy', manifestCache?.world?.foregroundCanopy],
    ['props.farmhouse', manifestCache?.props?.farmhouse],
    ['props.tree', manifestCache?.props?.tree],
    ['props.lantern', manifestCache?.props?.lantern]
  ];

  await Promise.all(
    slots.map(async ([key, path]) => {
      if (!path) return;
      const img = await loadImage(path);
      if (img) imageCache.set(key, img);
    })
  );

  return manifestCache;
}

export function getAssetImage(key) {
  return imageCache.get(key) || null;
}

export function getManifest() {
  return manifestCache;
}