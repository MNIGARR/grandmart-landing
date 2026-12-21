import * as THREE from 'three';

// Offline meshoptimizer reductions reuse original vertices, UVs, skin weights and textures.
// Each little-endian record is a 32-byte name, two uint32 counts and a uint16 index list.
export async function loadDetailLevels() {
  const levels = new Map<string, { vertices: number; indices: Uint16Array }>();
  try {
    const response = await fetch('/market/aisle.bin?v=2');
    if (!response.ok) return levels;
    const bytes = await response.arrayBuffer();
    const view = new DataView(bytes);
    const decoder = new TextDecoder();
    for (let offset = 0; offset + 40 <= bytes.byteLength;) {
      const name = decoder.decode(new Uint8Array(bytes, offset, 32)).split('\0')[0];
      const vertices = view.getUint32(offset + 32, true);
      const length = view.getUint32(offset + 36, true);
      offset += 40;
      if (!length || length % 3 || length * 2 > bytes.byteLength - offset) break;
      const indices = new Uint16Array(bytes, offset, length);
      if (indices.every((i) => i < vertices)) levels.set(name, { vertices, indices });
      offset += length * 2;
    }
  } catch {
    // The full geometry remains playable if a cached deployment lacks the optional file.
  }
  return levels;
}

export function createDetailLevels(levels: Awaited<ReturnType<typeof loadDetailLevels>>) {
  const reduced = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  function simplify(original: THREE.BufferGeometry, name: string) {
    const level = levels.get(name);
    if (!level || level.vertices !== original.attributes.position.count) return original;
    const cached = reduced.get(original);
    if (cached) return cached;
    const geo = new THREE.BufferGeometry();
    for (const [key, attr] of Object.entries(original.attributes)) geo.setAttribute(key, attr);
    geo.setIndex(new THREE.BufferAttribute(level.indices, 1));
    reduced.set(original, geo);
    return geo;
  }
  function person(group: THREE.Group, name: 'casual-man' | 'casual-woman' | 'business-woman') {
    const parts: { mesh: THREE.SkinnedMesh; full: THREE.BufferGeometry; far: THREE.BufferGeometry }[] = [];
    group.traverse((mesh) => {
      if (!(mesh instanceof THREE.SkinnedMesh)) return;
      const full = mesh.geometry;
      parts.push({ mesh, full, far: simplify(full, name) });
    });
    let close = false;
    return (distanceSq: number) => {
      close = distanceSq < (close ? 36 : 25);
      for (const part of parts) part.mesh.geometry = close ? part.full : part.far;
    };
  }
  return {
    simplify,
    person,
    dispose() {
      reduced.forEach((far, full) => {
        far.dispose();
        full.dispose();
      });
      reduced.clear();
    },
  };
}
