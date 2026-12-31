import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Marks something that moves by itself, so it is never joined to its surroundings. */
export function moves<T extends THREE.Object3D>(o: T): T {
  o.userData.moves = true;
  return o;
}

/**
 * Joins still parts that share a material into one mesh. A guitar is about a
 * hundred small parts, and drawing them one at a time is what makes 3D slow.
 */
export function compact(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert();
  const piles = new Map<string, THREE.Mesh[]>();
  const inside: THREE.Object3D[] = [];
  const visit = (o: THREE.Object3D) => {
    if (o !== root && o.userData.moves) return void inside.push(o);
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh) {
      const material = m.material as THREE.Material;
      if (material.visible && !material.transparent) {
        const key = [material.uuid, m.castShadow, m.receiveShadow, m.userData.drum].join();
        piles.set(key, [...(piles.get(key) ?? []), m]);
      }
    }
    o.children.forEach(visit);
  };
  visit(root);
  for (const pile of piles.values()) {
    if (pile.length < 2) continue;
    const parts = pile.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      return g.applyMatrix4(m.matrixWorld.clone().premultiply(home));
    });
    const joined = new THREE.Mesh(mergeGeometries(parts), pile[0].material);
    joined.castShadow = pile[0].castShadow;
    joined.receiveShadow = pile[0].receiveShadow;
    joined.userData.drum = pile[0].userData.drum;
    parts.forEach((p) => p.dispose());
    pile.forEach((m) => {
      m.geometry.dispose();
      // Keep any children in place; only the mesh itself has been absorbed.
      if (!m.children.length) m.removeFromParent();
      else (m as THREE.Mesh).geometry = new THREE.BufferGeometry();
    });
    root.add(joined);
  }
  inside.forEach(compact);
}
