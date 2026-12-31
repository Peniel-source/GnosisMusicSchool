import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { moves } from "./compact";
import { DRUM, type InstrumentId } from "@/lib/room/synth";

/** The instruments, modelled in code. Sizes are in metres. */

export type Instrument = {
  id: InstrumentId;
  group: THREE.Group;
  /** Moves the thing that makes `note`: a key, a string, a cymbal. */
  strike(note: number, len: number, vel: number): void;
  /** Returns false once everything has settled. */
  tick(dt: number): boolean;
  /** The note under a click when you are up close, or null to play the phrase. */
  pick?(hit: THREE.Intersection): number | null;
  /** Click area from across the room: width, height, depth and centre height. */
  size: [number, number, number, number];
};

type Mat = THREE.Material;
/** Only shiny things get full reflections, which cost several times more to draw. */
const std = (color: string | number, roughness = 0.5, metalness = 0) =>
  roughness < 0.35 || metalness ? new THREE.MeshStandardMaterial({ color, roughness, metalness }) : new THREE.MeshLambertMaterial({ color });
const lacquer = (color: string | number) => new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0.08 });

const make = () => ({
  brass: std("#e0a33a", 0.24, 1),
  chrome: std("#d7dfe0", 0.18, 1),
  black: std("#0b1214", 0.55),
  walnut: std("#5b3a22", 0.55),
  rose: std("#3a2217", 0.6),
  string: std("#f0e8d8", 0.3, 0.8),
  ivory: std("#f7f5ee", 0.3),
});
type Kit = ReturnType<typeof make>;

const mesh = (geometry: THREE.BufferGeometry, material: Mat, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...at);
  m.rotation.set(...turn);
  m.castShadow = m.receiveShadow = true;
  return m;
};
export const box = (w: number, h: number, d: number, material: Mat, at?: [number, number, number], turn?: [number, number, number], r = 0) =>
  mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), material, at, turn);
export const rod = (r: number, h: number, material: Mat, at?: [number, number, number], turn?: [number, number, number], top = r, sides = 20) =>
  mesh(new THREE.CylinderGeometry(top, r, h, sides), material, at, turn);
const ring = (r: number, t: number, material: Mat, at?: [number, number, number], turn?: [number, number, number]) => mesh(new THREE.TorusGeometry(r, t, 10, 48), material, at, turn);
const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

/** A straight rod between two points. */
function strut(a: THREE.Vector3, b: THREE.Vector3, r: number, material: Mat) {
  const m = rod(r, a.distanceTo(b), material, undefined, undefined, r, 10);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize());
  return m;
}

/** A tube whose width changes along the way, for horns. */
function horn(points: THREE.Vector3[], radius: (t: number) => number, material: Mat, steps = 120, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed, "centripetal");
  const g = new THREE.TubeGeometry(curve, steps, 1, 22, closed);
  const p = g.attributes.position, n = g.attributes.normal;
  const centre = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, centre);
    const r = radius(i / steps);
    for (let j = 0; j <= 22; j++) {
      const k = i * 23 + j;
      p.setXYZ(k, centre.x + n.getX(k) * r, centre.y + n.getY(k) * r, centre.z + n.getZ(k) * r);
    }
  }
  g.computeVertexNormals();
  const side = material.clone();
  side.side = THREE.DoubleSide;
  return mesh(g, side);
}

/** Springs shared by keys, strings and cymbals: hit it, and it settles by itself. */
class Shake {
  private level = 0;
  private time = 0;
  constructor(private apply: (wave: number, level: number) => void, private speed: number, private fade: number) {}
  hit(v: number) {
    this.level = Math.min(1.4, v);
    this.time = 0;
  }
  tick(dt: number) {
    if (!this.level) return false;
    this.time += dt;
    this.level *= Math.exp(-dt * this.fade);
    if (this.level < 0.004) this.level = 0;
    this.apply(Math.sin(this.time * this.speed) * this.level, this.level);
    return this.level > 0;
  }
}
const settle = (all: Iterable<Shake>, dt: number) => {
  let busy = false;
  for (const s of all) busy = s.tick(dt) || busy;
  return busy;
};

/* ── Piano ── */

function piano(k: Kit): Instrument {
  const group = new THREE.Group();
  const ebony = lacquer("#080d0f");
  // Seen from above, with y running away from the player.
  const outline = (inset = 0) => {
    const s = new THREE.Shape();
    const l = -0.76 + inset, r = 0.76 - inset, f = inset, b = 2.05 - inset;
    s.moveTo(l, f);
    s.lineTo(r, f);
    s.lineTo(r, 0.62);
    s.bezierCurveTo(r, 1.12, 0.14 - inset * 0.6, 1.02, 0.1 - inset * 0.6, 1.62);
    s.bezierCurveTo(0.08 - inset, b, -0.3, b, -0.42, b);
    s.bezierCurveTo(-0.68 + inset * 0.5, b, l, 1.9, l, 1.66);
    s.closePath();
    return s;
  };
  const flat = (shape: THREE.Shape, depth: number, bevel = 0) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 40 });
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const rim = outline();
  rim.holes.push(outline(0.045));
  group.add(mesh(flat(rim, 0.31, 0.006), ebony, [0, 0.68, 0]), mesh(flat(outline(0.02), 0.03), ebony, [0, 0.67, 0]));
  group.add(mesh(flat(outline(0.05), 0.02), std("#c98b3a", 0.38, 0.25), [0, 0.84, 0]));

  // The gold plate and strings you see under the lid.
  const plate = outline(0.07);
  for (const [x, y, rx, ry] of [[-0.45, 0.75, 0.13, 0.34], [-0.1, 0.72, 0.13, 0.32], [0.24, 0.62, 0.13, 0.22], [-0.4, 1.5, 0.15, 0.26]]) {
    const hole = new THREE.Path();
    hole.absellipse(x, y, rx, ry, 0, Math.PI * 2, true);
    plate.holes.push(hole);
  }
  group.add(mesh(flat(plate, 0.012, 0.003), k.brass, [0, 0.888, 0]));
  const strings = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0014, 0.0014, 1, 5), k.string, 60);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  for (let i = 0; i < 60; i++) {
    const t = i / 59, x = -0.64 + t * 1.28;
    const long = THREE.MathUtils.lerp(1.72, 0.42, Math.min(1, t * 1.15) ** 0.75);
    m4.compose(V(x, 0.915, -0.2 - long / 2), q, V(1, long, 1));
    strings.setMatrixAt(i, m4);
  }
  group.add(strings);

  // The lid, hinged on the long side and propped open.
  const lid = new THREE.Group();
  const top = mesh(flat(outline(-0.012), 0.016, 0.004), ebony, [0.772, 0, 0]);
  lid.add(top);
  lid.position.set(-0.772, 1.0, 0);
  lid.rotation.z = 0.62;
  group.add(lid, strut(V(0.68, 0.98, -0.55), V(0.44, 1.81, -0.55), 0.008, k.brass));

  // Keyboard end.
  group.add(box(1.52, 0.09, 0.24, ebony, [0, 0.675, 0.12], undefined, 0.012));
  for (const x of [-0.7, 0.7]) group.add(box(0.12, 0.13, 0.22, ebony, [x, 0.78, 0.115], undefined, 0.025));
  group.add(box(1.28, 0.1, 0.02, ebony, [0, 0.8, 0.005]), box(1.28, 0.008, 0.02, std("#8d2430", 0.9), [0, 0.752, 0.018]));
  group.add(box(0.78, 0.26, 0.018, ebony, [0, 1.13, -0.14], [-0.28, 0, 0], 0.008));
  for (const x of [-0.19, 0.19]) group.add(box(0.2, 0.25, 0.004, std("#f6f2e6", 0.9), [x * 0.55, 1.145, -0.122], [-0.28, 0, 0]));

  const isBlack = (n: number) => [1, 3, 6, 8, 10].includes(n % 12);
  const whites: number[] = [], blacks: number[] = [];
  for (let n = 21; n <= 108; n++) (isBlack(n) ? blacks : whites).push(n);
  const step = 1.27 / whites.length;
  const white = new THREE.InstancedMesh(new RoundedBoxGeometry(step - 0.0012, 0.022, 0.155, 2, 0.002), k.ivory, whites.length);
  const black = new THREE.InstancedMesh(new RoundedBoxGeometry(0.0125, 0.02, 0.095, 2, 0.003), std("#0a0f11", 0.25), blacks.length);
  const homes = new Map<number, { set: THREE.InstancedMesh; i: number; at: THREE.Vector3 }>();
  whites.forEach((n, i) => homes.set(n, { set: white, i, at: V(-0.635 + step * (i + 0.5), 0.743, 0.095) }));
  blacks.forEach((n, i) => homes.set(n, { set: black, i, at: V(-0.635 + step * whites.filter((w) => w < n).length, 0.761, 0.066) }));
  const glow = new THREE.Color("#45ddcd"), plain = new THREE.Color("#ffffff"), mix = new THREE.Color();
  const pose = (n: number, down: number) => {
    const home = homes.get(n)!;
    home.set.setMatrixAt(home.i, m4.makeTranslation(home.at.x, home.at.y - down * 0.011, home.at.z));
    home.set.setColorAt(home.i, mix.copy(plain).lerp(glow, down * 0.75));
    home.set.instanceMatrix.needsUpdate = true;
    if (home.set.instanceColor) home.set.instanceColor.needsUpdate = true;
  };
  homes.forEach((_, n) => pose(n, 0));
  white.receiveShadow = black.receiveShadow = true;
  group.add(white, black);

  for (const [x, z] of [[-0.62, -0.02], [0.62, -0.02], [-0.36, -1.72]]) {
    group.add(rod(0.035, 0.6, ebony, [x, 0.38, z], undefined, 0.062), rod(0.03, 0.03, k.brass, [x, 0.065, z]), rod(0.035, 0.03, k.brass, [x, 0.035, z], [0, 0, Math.PI / 2]));
  }
  group.add(box(0.2, 0.05, 0.08, ebony, [0, 0.14, -0.1]), rod(0.012, 0.5, ebony, [-0.06, 0.4, -0.1]), rod(0.012, 0.5, ebony, [0.06, 0.4, -0.1]));
  for (const x of [-0.055, 0, 0.055]) group.add(box(0.024, 0.01, 0.1, k.brass, [x, 0.12, -0.02], undefined, 0.004));

  const bench = new THREE.Group();
  bench.add(box(0.78, 0.09, 0.34, std("#16474c", 0.7), [0, 0.47, 0], undefined, 0.03), box(0.76, 0.05, 0.32, ebony, [0, 0.41, 0]));
  for (const x of [-0.33, 0.33]) for (const z of [-0.12, 0.12]) bench.add(rod(0.016, 0.4, ebony, [x, 0.2, z], undefined, 0.024));
  bench.position.set(0.05, 0, 0.62);
  bench.rotation.y = 0.1;
  group.add(bench);

  const held = new Map<number, { left: number; down: number }>();
  return {
    id: "piano",
    group,
    size: [1.7, 1.9, 2.5, 0.9],
    strike: (note, len) => void held.set(note, { left: Math.max(0.14, len * 0.8), down: 0 }),
    tick(dt) {
      held.forEach((h, n) => {
        h.left -= dt;
        h.down += ((h.left > 0 ? 1 : 0) - h.down) * Math.min(1, dt * (h.left > 0 ? 40 : 14));
        if (h.left <= 0 && h.down < 0.01) {
          h.down = 0;
          held.delete(n);
        }
        pose(n, h.down);
      });
      return held.size > 0;
    },
    pick: ({ object, instanceId }) => (instanceId === undefined ? null : object === white ? whites[instanceId] : object === black ? blacks[instanceId] : null),
  };
}

/* ── Drums ── */

function badge(text: string, ink: string, paper: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = paper;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = g.fillStyle = ink;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(256, 256, 214, 0, 7);
  g.stroke();
  g.font = `600 104px ${getComputedStyle(document.body).fontFamily}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 262, 380);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function drums(k: Kit): Instrument {
  const group = new THREE.Group();
  const shell = lacquer("#065f5c");
  const skin = std("#f4f1e8", 0.75);
  const shakes = new Map<number, Shake>();
  const piece = (id: number, o: THREE.Object3D) => {
    o.traverse((c) => (c.userData.drum = id));
    group.add(moves(o));
    return o;
  };
  const tub = (r: number, h: number) => {
    const g = new THREE.Group();
    g.add(rod(r, h, shell, undefined, undefined, r, 48), rod(r * 0.985, 0.006, skin, [0, h / 2 + 0.004, 0], undefined, r * 0.985, 48), rod(r * 0.985, 0.006, skin, [0, -h / 2 - 0.004, 0], undefined, r * 0.985, 48));
    for (const y of [h / 2, -h / 2]) g.add(ring(r + 0.006, 0.0075, k.chrome, [0, y, 0], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      g.add(rod(0.005, h * 0.9, k.chrome, [Math.cos(a) * (r + 0.01), 0, Math.sin(a) * (r + 0.01)], undefined, 0.005, 6));
    }
    return g;
  };
  const bounce = (id: number, o: THREE.Object3D, amount: number) => {
    const y = o.position.y;
    shakes.set(id, new Shake((w) => (o.position.y = y - Math.abs(w) * amount), 34, 11));
  };

  const kick = new THREE.Group();
  const drum = tub(0.29, 0.4);
  drum.rotation.x = Math.PI / 2;
  const face = mesh(new THREE.CircleGeometry(0.282, 56), new THREE.MeshLambertMaterial({ map: badge("Gnosis", "#f3c25f", "#0a2a2e") }), [0, 0, 0.212]);
  kick.add(drum, face);
  for (const x of [-0.26, 0.26]) kick.add(strut(V(x, -0.12, 0.12), V(x * 1.35, -0.3, 0.26), 0.009, k.chrome));
  kick.position.set(0, 0.31, 0);
  piece(DRUM.kick, kick);
  shakes.set(DRUM.kick, new Shake((w) => kick.scale.set(1 + w * 0.018, 1 + w * 0.018, 1 - w * 0.03), 40, 12));

  for (const [id, r, h, x, y, z, tx, tz] of [
    [DRUM.tomHigh, 0.135, 0.19, -0.19, 0.79, 0.0, -0.28, 0.1], [DRUM.tomMid, 0.155, 0.21, 0.19, 0.79, 0.0, -0.28, -0.1],
    [DRUM.tomLow, 0.205, 0.38, 0.6, 0.45, -0.3, 0, 0], [DRUM.snare, 0.18, 0.14, -0.46, 0.6, -0.36, -0.06, 0],
  ]) {
    const t = tub(r, h);
    t.position.set(x, y, z);
    t.rotation.set(tx, 0, tz);
    piece(id, t);
    bounce(id, t, 0.012);
  }
  group.add(strut(V(-0.05, 0.58, -0.02), V(-0.1, 0.8, 0), 0.012, k.chrome), strut(V(0.05, 0.58, -0.02), V(0.1, 0.8, 0), 0.012, k.chrome));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5, c = Math.cos(a), s = Math.sin(a);
    group.add(strut(V(0.6 + c * 0.215, 0.5, -0.3 + s * 0.215), V(0.6 + c * 0.225, 0, -0.3 + s * 0.225), 0.008, k.chrome));
    group.add(strut(V(-0.46, 0.34, -0.36), V(-0.46 + c * 0.24, 0, -0.36 + s * 0.24), 0.008, k.chrome), strut(V(-0.46, 0.34, -0.36), V(-0.46 + c * 0.17, 0.53, -0.36 + s * 0.17), 0.007, k.chrome));
  }

  const cymbal = (r: number) => {
    const profile = [[0, 0.028], [0.016, 0.028], [0.034, 0.014], [r * 0.6, 0.004], [r, -0.012], [r, -0.0135], [r * 0.6, 0.002], [0.034, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
    const bronze = std("#d9a441", 0.28, 1);
    bronze.side = THREE.DoubleSide;
    return mesh(new THREE.LatheGeometry(profile, 56), bronze);
  };
  const stand = (x: number, z: number, h: number) => {
    group.add(rod(0.011, h - 0.1, k.chrome, [x, h / 2 + 0.05, z], undefined, 0.007));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + x;
      group.add(strut(V(x, 0.3, z), V(x + Math.cos(a) * 0.24, 0.01, z + Math.sin(a) * 0.24), 0.007, k.chrome));
    }
    group.add(rod(0.014, 0.02, k.black, [x, h + 0.035, z]));
  };
  for (const [id, r, x, y, z, tx, tz] of [[DRUM.crash, 0.225, -0.5, 1.24, 0.02, 0.26, 0.16], [DRUM.ride, 0.27, 0.62, 1.12, 0.1, 0.28, -0.2]]) {
    const pivot = new THREE.Group();
    pivot.add(cymbal(r));
    pivot.position.set(x, y, z);
    pivot.rotation.set(tx, 0, tz);
    piece(id, pivot);
    stand(x, z, y - 0.02);
    shakes.set(id, new Shake((w) => pivot.rotation.set(tx + w * 0.3, 0, tz + w * 0.16), 13, 1.7));
  }
  const hats = new THREE.Group();
  const upper = cymbal(0.17), lower = cymbal(0.17);
  lower.rotation.x = Math.PI;
  lower.position.y = -0.03;
  hats.add(moves(upper), lower);
  hats.position.set(-0.8, 0.86, -0.2);
  piece(DRUM.hat, hats);
  stand(-0.8, -0.2, 0.9);
  shakes.set(DRUM.hat, new Shake((w, l) => ((upper.position.y = l * 0.014), (upper.rotation.z = w * 0.05)), 40, 9));
  shakes.get(DRUM.hat)!.hit(0.003);

  group.add(rod(0.17, 0.09, k.black, [0, 0.52, -0.85], undefined, 0.17, 40), rod(0.016, 0.48, k.chrome, [0, 0.25, -0.85]));
  for (let i = 0; i < 3; i++) group.add(strut(V(0, 0.2, -0.85), V(Math.cos(i * 2.1) * 0.22, 0.01, -0.85 + Math.sin(i * 2.1) * 0.22), 0.009, k.chrome));

  return {
    id: "drums",
    group,
    size: [2, 1.4, 1.5, 0.7],
    strike: (note, _len, vel) => shakes.get(note)?.hit(vel),
    tick: (dt) => settle(shakes.values(), dt),
    pick: ({ object }) => (object.userData.drum as number | undefined) ?? null,
  };
}

/* ── Guitars: lying along y, strings facing +z ── */

type Look = {
  id: "acoustic" | "electric" | "bass";
  body: THREE.Shape;
  depth: number;
  finish: Mat;
  scale: number;
  open: number[];
  neck: number;
  bridge: number;
};

function guitar(k: Kit, look: Look): Instrument {
  const { id, scale, open, bridge } = look;
  const group = new THREE.Group(), g = new THREE.Group();
  const front = look.depth / 2;
  const body = new THREE.ExtrudeGeometry(look.body, { depth: look.depth - 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 4, curveSegments: 36 });
  body.translate(0, 0, -front + 0.01);
  g.add(mesh(body, look.finish));

  const nut = bridge + scale;
  const heel = bridge + scale * (id === "acoustic" ? 0.42 : 0.3);
  const wide = look.neck;
  const maple = id === "acoustic" ? k.walnut : std("#c79355", 0.45);
  g.add(box(wide, nut - heel + 0.02, 0.026, maple, [0, (nut + heel) / 2, front + 0.002], undefined, 0.006));
  g.add(box(wide, nut - bridge - scale * 0.24, 0.006, k.rose, [0, (nut + bridge + scale * 0.24) / 2, front + 0.017]));
  const z = front + 0.024;
  for (let f = 1; f <= (id === "acoustic" ? 18 : 21); f++) {
    const y = bridge + scale / 2 ** (f / 12);
    g.add(box(wide, 0.0016, 0.0022, k.chrome, [0, y, front + 0.0205]));
    if ([3, 5, 7, 9, 12, 15].includes(f)) g.add(rod(0.0032, 0.001, k.ivory, [0, y + (scale / 2 ** ((f - 1) / 12) - scale / 2 ** (f / 12)) / 2, front + 0.0203], [Math.PI / 2, 0, 0]));
  }
  const headLong = id === "bass" ? 0.22 : 0.17;
  g.add(box(wide * 1.55, headLong, 0.016, id === "electric" ? look.finish : k.walnut, [0, nut + headLong / 2 + 0.004, front - 0.002], [-0.12, 0, 0], 0.007));
  open.forEach((_, i) => {
    const pairs = open.length === 4 ? 4 : 3;
    const left = open.length === 4 || i < 3;
    const y = nut + 0.035 + (i % pairs) * ((headLong - 0.05) / (pairs - 1));
    g.add(rod(0.0055, 0.03, k.chrome, [(left ? -1 : 1) * wide * 0.52, y, front + 0.012], [Math.PI / 2, 0, 0]), rod(0.009, 0.014, k.chrome, [(left ? -1 : 1) * (wide * 0.78 + 0.014), y, front - 0.004], [0, 0, Math.PI / 2]));
  });

  if (id === "acoustic") {
    g.add(mesh(new THREE.CircleGeometry(0.05, 48), std("#120a06", 1), [0, 0.105, front + 0.0012]));
    for (const [r, m] of [[0.054, k.rose], [0.061, k.ivory], [0.064, k.rose]] as const) g.add(mesh(new THREE.TorusGeometry(r, 0.0013, 6, 60), m, [0, 0.105, front + 0.001]));
    g.add(box(0.16, 0.028, 0.012, k.rose, [0, bridge - 0.006, front + 0.006], undefined, 0.004), box(0.075, 0.003, 0.006, k.ivory, [0, bridge, front + 0.014]));
    const guard = new THREE.Shape();
    guard.moveTo(0.05, 0.13);
    guard.bezierCurveTo(0.12, 0.13, 0.115, 0.03, 0.09, -0.02);
    guard.bezierCurveTo(0.06, -0.02, 0.055, 0.04, 0.04, 0.06);
    g.add(mesh(new THREE.ShapeGeometry(guard, 24), std("#2a120b", 0.25), [0, 0, front + 0.0015]));
  } else {
    const plate = id === "electric" ? k.ivory : std("#0d1517", 0.35);
    const s = new THREE.Shape();
    s.moveTo(-0.055, 0.2);
    s.bezierCurveTo(0.02, 0.24, 0.07, 0.2, 0.09, 0.13);
    s.bezierCurveTo(0.1, 0.06, 0.13, 0.0, 0.1, -0.06);
    s.bezierCurveTo(0.05, -0.09, 0.03, -0.02, -0.06, 0.0);
    s.closePath();
    const guard = new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false });
    g.add(mesh(guard, plate, [0, 0, front]));
    for (const y of id === "electric" ? [bridge + 0.045, bridge + 0.1, bridge + 0.155] : [bridge + 0.06, bridge + 0.13]) g.add(box(id === "electric" ? 0.076 : 0.09, id === "electric" ? 0.018 : 0.026, 0.012, id === "electric" ? k.black : k.chrome, [0, y, front + 0.006], undefined, 0.005));
    g.add(box(0.084, 0.034, 0.012, k.chrome, [0, bridge - 0.008, front + 0.006], undefined, 0.003));
    for (const [x, y] of [[0.085, -0.055], [0.105, -0.095], [0.115, -0.135]]) g.add(rod(0.011, 0.014, id === "electric" ? k.ivory : k.chrome, [x, y, front + 0.008], [Math.PI / 2, 0, 0]));
  }

  // Low string on the left, as you face the guitar.
  const strings = open.map((_, i) => {
    const spread = (at: number) => (i / (open.length - 1) - 0.5) * at;
    const thick = THREE.MathUtils.lerp(id === "bass" ? 0.0019 : 0.0012, id === "bass" ? 0.0012 : 0.0006, i / (open.length - 1));
    const s = strut(V(spread(wide * 1.18), bridge, z), V(spread(wide * 0.8), nut, z - 0.002), thick, k.string);
    s.userData.string = i;
    // A wider target than the string itself.
    const target = strut(V(spread(wide * 1.18), bridge, z), V(spread(wide * 0.8), nut, z), 0.006, new THREE.MeshBasicMaterial({ visible: false }));
    target.userData.string = i;
    target.castShadow = false;
    g.add(moves(s), moves(target));
    return s;
  });
  const shakes = strings.map((s) => {
    const x = s.position.x;
    return new Shake((w, l) => {
      s.position.x = x + w * 0.0035;
      s.scale.x = 1 + l * 2.2;
    }, 95, 2.4);
  });
  /** The string a note would be played on: the highest one that is not above it. */
  const stringFor = (note: number) => Math.max(0, open.findLastIndex((o) => o <= note));

  // Standing up, leaning back on its stand.
  const lift = { acoustic: 0.42, electric: 0.42, bass: 0.42 }[id];
  g.position.set(0, lift, 0);
  g.rotation.x = -0.17;
  group.add(g);
  const back = -0.16;
  for (const s of [-1, 1]) {
    group.add(strut(V(s * 0.02, 0.62, back - 0.05), V(s * 0.17, 0.012, 0.1), 0.009, k.black), strut(V(s * 0.09, 0.2, 0.0), V(s * 0.09, 0.2, 0.13), 0.009, k.black));
    group.add(strut(V(s * 0.02, 0.62, back - 0.05), V(s * 0.11, 0.012, -0.32), 0.009, k.black));
  }
  group.add(strut(V(-0.12, 0.2, 0.01), V(0.12, 0.2, 0.01), 0.009, k.black));

  return {
    id,
    group,
    size: [0.62, 1.4, 0.6, 0.72],
    strike: (note, _len, vel) => shakes[stringFor(note)].hit(vel),
    tick: (dt) => settle(shakes, dt),
    pick({ object, point }) {
      const i = object.userData.string as number | undefined;
      if (i === undefined) return null;
      // Further up the neck, higher notes: click on a fret to play it.
      const y = g.worldToLocal(point.clone()).y;
      const fret = y <= heel ? 0 : Math.max(0, Math.min(12, Math.ceil(12 * Math.log2(scale / Math.max(0.01, y - bridge)))));
      return open[i] + fret;
    },
  };
}

const acousticBody = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.235);
  s.bezierCurveTo(0.14, -0.235, 0.2, -0.16, 0.2, -0.07);
  s.bezierCurveTo(0.2, 0.02, 0.125, 0.04, 0.125, 0.105);
  s.bezierCurveTo(0.125, 0.15, 0.148, 0.165, 0.146, 0.21);
  s.bezierCurveTo(0.143, 0.265, 0.07, 0.275, 0, 0.265);
  s.bezierCurveTo(-0.07, 0.275, -0.143, 0.265, -0.146, 0.21);
  s.bezierCurveTo(-0.148, 0.165, -0.125, 0.15, -0.125, 0.105);
  s.bezierCurveTo(-0.125, 0.04, -0.2, 0.02, -0.2, -0.07);
  s.bezierCurveTo(-0.2, -0.16, -0.14, -0.235, 0, -0.235);
  return s;
};
const solidBody = (long: number) => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.215);
  s.bezierCurveTo(0.12, -0.225, 0.178, -0.16, 0.168, -0.07);
  s.bezierCurveTo(0.16, 0, 0.12, 0.04, 0.132, 0.11);
  s.bezierCurveTo(0.142, 0.17, 0.152, 0.2, 0.12, 0.215);
  s.bezierCurveTo(0.085, 0.225, 0.07, 0.15, 0.035, 0.138);
  s.lineTo(-0.035, 0.138);
  s.bezierCurveTo(-0.07, 0.15, -0.085, 0.24 + long, -0.125, 0.235 + long);
  s.bezierCurveTo(-0.165, 0.22 + long, -0.145, 0.15, -0.13, 0.09);
  s.bezierCurveTo(-0.115, 0.03, -0.16, 0, -0.166, -0.08);
  s.bezierCurveTo(-0.17, -0.17, -0.11, -0.205, 0, -0.215);
  return s;
};

/* ── Winds and voice ── */

/** Things that sway and glow as a whole, because nothing on them is a string or a key. */
function sway(id: InstrumentId, group: THREE.Group, moving: THREE.Object3D, size: Instrument["size"], valves: THREE.Object3D[] = []): Instrument {
  moves(moving);
  valves.forEach(moves);
  const lean = new Shake((w, l) => {
    moving.rotation.z = w * 0.035;
    moving.scale.setScalar(1 + l * 0.018);
  }, 9, 2.6);
  const homes = valves.map((v) => v.position.y);
  const press = valves.map((v, i) => new Shake((_, l) => (v.position.y = homes[i] - Math.min(1, l * 1.6) * 0.016), 1, 5));
  return {
    id,
    group,
    size,
    strike(note, _len, vel) {
      lean.hit(vel);
      press.forEach((p, i) => (note * 7 + i * 3) % 5 < 3 && p.hit(1));
    },
    tick: (dt) => settle([lean, ...press], dt),
  };
}

function sax(k: Kit): Instrument {
  const group = new THREE.Group(), s = new THREE.Group();
  const gold = std("#e8a83c", 0.2, 1);
  // Mouthpiece, neck, down the body, round the bow and up into the bell.
  s.add(horn(
    [V(-0.2, 0.735), V(-0.165, 0.76), V(-0.1, 0.772), V(-0.045, 0.75), V(-0.03, 0.69), V(-0.026, 0.5), V(-0.02, 0.28), V(-0.012, 0.12), V(0.012, 0.035), V(0.075, 0.0), V(0.138, 0.04), V(0.16, 0.13), V(0.176, 0.26), V(0.205, 0.37)],
    (t) => 0.0085 + 0.034 * Math.max(0, (t - 0.1) / 0.8) ** 1.25 + (t > 0.84 ? 0.075 * ((t - 0.84) / 0.16) ** 2.4 : 0), gold, 170
  ));
  s.add(rod(0.0115, 0.085, k.black, [-0.228, 0.71, 0], [0, 0, 2.27], 0.0075));
  for (const [x, y, r] of [[-0.03, 0.74, 0.016], [0.0, 0.105, 0.036], [0.155, 0.105, 0.05]]) s.add(ring(r, 0.004, gold, [x, y, 0], [Math.PI / 2, x > 0.1 ? 0.2 : 0, 0]));
  s.add(ring(0.118, 0.005, gold, [0.206, 0.372, 0], [Math.PI / 2 - 0.02, 0.26, 0]));
  const keys: THREE.Object3D[] = [];
  for (let i = 0; i < 9; i++) {
    const y = 0.63 - i * 0.056, r = 0.0125 + i * 0.0012;
    const key = new THREE.Group();
    key.add(rod(r, 0.005, gold, [0, 0, 0], [Math.PI / 2, 0, 0], r, 26), rod(r * 0.55, 0.004, k.ivory, [0, 0, 0.004], [Math.PI / 2, 0, 0]));
    key.position.set(-0.027 + i * 0.0014, y, 0.026 + i * 0.0021);
    s.add(key);
  }
  for (const [x, z] of [[-0.052, 0.02], [0.006, 0.026]]) s.add(strut(V(x, 0.66, z - 0.004), V(x + 0.012, 0.13, z + 0.012), 0.0024, gold));
  for (const [x, y, r] of [[0.07, 0.12, 0.024], [0.115, 0.2, 0.026], [0.128, 0.265, 0.024]]) s.add(rod(r, 0.006, gold, [x, y, 0.047], [Math.PI / 2, 0, 0], r, 30));
  s.add(strut(V(-0.005, 0.24, 0), V(0.14, 0.24, 0), 0.004, gold));
  s.position.set(-0.02, 0.36, 0.04);
  s.rotation.set(-0.12, 0.45, 0.1);
  s.scale.setScalar(1.08);
  group.add(s);
  for (let i = 0; i < 3; i++) group.add(strut(V(0, 0.3, 0), V(Math.cos(i * 2.094 + 0.5) * 0.24, 0.01, Math.sin(i * 2.094 + 0.5) * 0.24), 0.009, k.black));
  group.add(rod(0.012, 0.28, k.black, [0, 0.36, -0.03]), strut(V(0, 0.42, -0.03), V(0.09, 0.4, 0.04), 0.01, k.black), strut(V(0, 0.48, -0.03), V(-0.02, 0.72, -0.03), 0.009, k.black));
  return sway("sax", group, s, [0.62, 1.25, 0.6, 0.65], keys);
}

function trumpet(k: Kit): Instrument {
  const group = new THREE.Group(), t = new THREE.Group();
  const gold = std("#efb648", 0.16, 1);
  // Lead pipe, tuning slide, then the long run out to the bell.
  t.add(horn([V(-0.27, 0.05), V(-0.1, 0.05), V(0.13, 0.05), V(0.17, 0.042), V(0.187, 0.01), V(0.17, -0.022), V(0.13, -0.03), V(0.02, -0.03)], (q) => 0.0052 + q * 0.0008, gold));
  t.add(horn([V(-0.02, -0.03, 0.022), V(-0.15, -0.03, 0.022), V(-0.19, -0.022, 0.022), V(-0.207, 0.01, 0.022), V(-0.19, 0.042, 0.022), V(-0.15, 0.05, 0.022), V(0.05, 0.05, 0.022), V(0.2, 0.05, 0.022), V(0.33, 0.05, 0.022)],
    (q) => 0.0058 + 0.0055 * q * q + (q > 0.7 ? 0.05 * ((q - 0.7) / 0.3) ** 3.4 : 0), gold, 170));
  t.add(ring(0.061, 0.0028, gold, [0.33, 0.05, 0.022], [0, Math.PI / 2, 0]));
  t.add(rod(0.012, 0.045, k.chrome, [-0.285, 0.05, 0], [0, 0, -Math.PI / 2], 0.006), rod(0.0135, 0.006, k.chrome, [-0.308, 0.05, 0], [0, 0, Math.PI / 2]));
  const valves: THREE.Object3D[] = [];
  [-0.034, 0, 0.034].forEach((x) => {
    t.add(rod(0.0135, 0.125, gold, [x, 0.005, 0.011]), rod(0.0148, 0.012, gold, [x, 0.066, 0.011]), rod(0.0148, 0.012, gold, [x, -0.058, 0.011]));
    const cap = new THREE.Group();
    cap.add(rod(0.003, 0.03, k.chrome), rod(0.0095, 0.005, k.ivory, [0, 0.016, 0]));
    cap.position.set(x, 0.088, 0.011);
    t.add(cap);
    valves.push(cap);
  });
  t.add(strut(V(-0.09, 0.05, 0.002), V(-0.09, 0.05, 0.022), 0.003, gold), ring(0.013, 0.0024, gold, [0.09, 0.027, 0.011]));
  t.scale.setScalar(1.35);
  t.position.set(0, 0.93, 0);
  t.rotation.set(0, 0, 0.22);
  group.add(t, rod(0.17, 0.02, k.black, [0, 0.01, 0], undefined, 0.165, 40), rod(0.011, 0.86, k.black, [0, 0.44, 0]), rod(0.022, 0.05, k.brass, [0, 0.855, 0], undefined, 0.012));
  return sway("trumpet", group, t, [0.8, 1.2, 0.5, 0.62], valves);
}

function mic(k: Kit): Instrument {
  const group = new THREE.Group(), m = new THREE.Group();
  const mesh4 = std("#e9c06a", 0.35, 1);
  // The rounded stage microphone, with its ribs.
  const ribs = 7;
  m.add(mesh(new THREE.CapsuleGeometry(0.036, 0.07, 10, 32), std("#1a2528", 0.6, 0.4)));
  for (let i = 0; i < ribs; i++) {
    const x = (i / (ribs - 1) - 0.5) * 0.062;
    const bar = mesh(new THREE.TorusGeometry(0.0385, 0.0022, 8, 40), mesh4, [0, 0, 0]);
    bar.scale.set(Math.sqrt(Math.max(0.05, 1 - (x / 0.042) ** 2)), 1.95, 1);
    bar.rotation.y = Math.PI / 2;
    bar.position.x = x;
    m.add(bar);
  }
  m.add(mesh(new THREE.TorusGeometry(0.039, 0.007, 10, 48), mesh4, [0, 0.004, 0], [Math.PI / 2, 0, 0]), rod(0.012, 0.05, k.chrome, [0, -0.088, 0]));
  m.position.set(0, 1.46, 0.02);
  m.rotation.x = -0.24;
  m.scale.setScalar(1.25);
  group.add(m, rod(0.15, 0.02, k.black, [0, 0.01, 0], undefined, 0.14, 48), rod(0.0105, 0.86, k.chrome, [0, 0.44, 0]), rod(0.0075, 0.5, k.chrome, [0, 1.1, 0]), rod(0.016, 0.07, k.black, [0, 0.88, 0]));
  const cable = new THREE.CatmullRomCurve3([V(0, 1.34, 0.0), V(0.03, 1.1, 0.03), V(-0.02, 0.6, 0.03), V(0.02, 0.1, 0.05), V(0.12, 0.012, 0.16), V(0.4, 0.01, 0.1), V(0.55, 0.01, -0.35), V(0.25, 0.01, -0.7)]);
  group.add(mesh(new THREE.TubeGeometry(cable, 90, 0.005, 8), k.black));
  return sway("mic", group, m, [0.4, 1.7, 0.4, 0.85]);
}

export function buildInstruments(): Record<InstrumentId, Instrument> {
  const k = make();
  return {
    piano: piano(k),
    drums: drums(k),
    electric: guitar(k, { id: "electric", body: solidBody(0), depth: 0.045, finish: lacquer("#c9780f"), scale: 0.62, open: [40, 45, 50, 55, 59, 64], neck: 0.044, bridge: -0.1 }),
    bass: guitar(k, { id: "bass", body: solidBody(0.05), depth: 0.045, finish: lacquer("#07474c"), scale: 0.8, open: [28, 33, 38, 43], neck: 0.048, bridge: -0.12 }),
    acoustic: guitar(k, { id: "acoustic", body: acousticBody(), depth: 0.1, finish: lacquer("#a55a22"), scale: 0.62, open: [40, 45, 50, 55, 59, 64], neck: 0.05, bridge: -0.105 }),
    sax: sax(k),
    trumpet: trumpet(k),
    mic: mic(k),
  };
}
