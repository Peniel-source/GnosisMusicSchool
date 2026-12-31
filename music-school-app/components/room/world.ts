import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { BEAT, INSTRUMENTS, PHRASES, sound, type InstrumentId } from "@/lib/room/synth";
import { finale, hall, studioPhotos, walls, type Photo } from "@/lib/room/photos";
import { compact, moves } from "./compact";
import { box, buildInstruments, rod, type Instrument } from "./instruments";

export type Place =
  | { at: "studio" }
  | { at: "instrument"; id: InstrumentId }
  | { at: "gallery" }
  | { at: "photo"; id: string };

export type World = {
  go(place: Place): void;
  play(id: InstrumentId): void;
  walk(by: number): void;
  setShow(on: boolean): void;
  dispose(): void;
};

type Events = {
  onPlace(place: Place): void;
  onHover(name: string | null, x: number, y: number): void;
  onPlay(id: InstrumentId, playing: boolean): void;
  onLights(show: boolean): void;
  onReady(): void;
};

const HALL = { x: 4.3, from: -5.2, to: -30.5, half: 2.7, height: 3.7, stop: 6.4 };
const DOOR = { half: 0.85, height: 2.55 };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ── Painted surfaces ── */

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

const planks = (tones: string[], repeat: [number, number]) =>
  paint(1024, 1024, (g) => {
    for (let i = 0; i < 8; i++) {
      let y = -((i * 397) % 700);
      for (let n = 0; y < 1024; n++) {
        const long = 520 + ((i * 131 + n * 211) % 260);
        g.fillStyle = tones[(i * 3 + n * 5) % tones.length];
        g.fillRect(i * 128, y, 128, long);
        g.globalAlpha = 0.09;
        for (let s = 0; s < 26; s++) {
          g.fillStyle = s % 3 ? "#1d0f06" : "#ffe3b8";
          g.fillRect(i * 128 + ((s * 47 + n * 13 + i * 7) % 128), y, 1 + (s % 3), long);
        }
        g.globalAlpha = 0.6;
        g.fillStyle = "#140a05";
        g.fillRect(i * 128, y, 128, 2);
        g.fillRect(i * 128, y, 2, long);
        g.globalAlpha = 1;
        y += long;
      }
    }
  }, repeat);

/** Soft light on a surface, drawn once: far cheaper than another lamp. */
const pool = (rgb: string) =>
  paint(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [at, a] of [[0, 1], [0.25, 0.62], [0.5, 0.26], [0.75, 0.07], [1, 0]]) r.addColorStop(at, `rgba(${rgb},${a})`);
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  });

const glowing = (map: THREE.Texture, opacity = 1) =>
  new THREE.MeshBasicMaterial({ map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

function words(text: string, color: string, size = 120, weight = 600, halo?: string) {
  const font = `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width + size * 1.4), h = Math.ceil(size * 2.2);
  const map = paint(w, h, (g) => {
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (halo) {
      g.shadowColor = halo;
      g.lineJoin = "round";
      for (const [blur, line] of [[size * 0.5, 7], [size * 0.22, 6], [6, 4]]) {
        g.shadowBlur = blur;
        g.lineWidth = line;
        g.strokeStyle = color;
        g.strokeText(text, w / 2, h / 2);
      }
    } else {
      g.fillStyle = color;
      g.fillText(text, w / 2, h / 2);
    }
  });
  return { map, ratio: w / h };
}

/* ── The world ── */

export function createWorld(canvas: HTMLCanvasElement, start: Place, on: Events): World {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Nothing big moves, so shadows are drawn once.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#04171a");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const surroundings = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = surroundings;
  scene.environmentIntensity = 0.34;

  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 60);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Full reflections cost several times more to draw, so only shiny things get them.
  const std = (color: string, roughness = 0.85, metalness = 0, extra = {}) =>
    roughness < 0.35 || metalness ? new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }) : new THREE.MeshLambertMaterial({ color, ...extra });
  const plane = (w: number, h: number, material: THREE.Material, at: [number, number, number], turn: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(...at);
    m.rotation.set(...turn);
    return m;
  };

  const walnut = std("#6b452a", 0.6), brass = std("#e0a33a", 0.26, 1), black = std("#0c1517", 0.6);
  const warmPool = pool("255,196,120"), tealPool = pool("69,221,205"), shade = pool("0,0,0");

  /* Studio shell: 12 wide, 4 high, open behind the camera. */
  const matte = (color: string, extra = {}) => std(color, 1, 0, extra);
  const plaster = matte("#12484e");
  const floor = plane(12.4, 13, std("#ffffff", 0.42, 0, { map: planks(["#7a4f2e", "#86582f", "#6e4527", "#8f6238", "#754b2a"], [2.4, 2.6]) }), [0, 0, 1.9], [-Math.PI / 2, 0, 0]);
  floor.receiveShadow = true;
  scene.add(floor, plane(12.4, 13, matte("#0a2c30"), [0, 4, 1.9], [Math.PI / 2, 0, 0]));

  const back = new THREE.Shape();
  back.moveTo(-6, 0);
  back.lineTo(HALL.x - DOOR.half, 0);
  back.lineTo(HALL.x - DOOR.half, DOOR.height - DOOR.half);
  back.absarc(HALL.x, DOOR.height - DOOR.half, DOOR.half, Math.PI, 0, true);
  back.lineTo(HALL.x + DOOR.half, 0);
  back.lineTo(6, 0);
  back.lineTo(6, 4);
  back.lineTo(-6, 4);
  back.closePath();
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(back, { depth: 0.4, bevelEnabled: false, curveSegments: 40 }), plaster);
  wall.position.z = -4.9;
  wall.receiveShadow = true;
  scene.add(wall);
  for (const s of [-1, 1]) {
    const side = plane(12.6, 4, plaster, [s * 6, 2, 1.8], [0, -s * Math.PI / 2, 0]);
    side.receiveShadow = true;
    scene.add(side);
  }
  // Brass edge round the arch.
  const edge = new THREE.CurvePath<THREE.Vector3>();
  const l = HALL.x - DOOR.half - 0.03, r = HALL.x + DOOR.half + 0.03, spring = DOOR.height - DOOR.half;
  const arc = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => V(HALL.x - Math.cos((i / 24) * Math.PI) * (DOOR.half + 0.03), spring + Math.sin((i / 24) * Math.PI) * (DOOR.half + 0.03), -4.49)));
  edge.add(new THREE.LineCurve3(V(l, 0, -4.49), V(l, spring, -4.49)));
  edge.add(arc);
  edge.add(new THREE.LineCurve3(V(r, spring, -4.49), V(r, 0, -4.49)));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(edge as unknown as THREE.Curve<THREE.Vector3>, 160, 0.022, 8), brass));

  // Walnut slats up to a glowing rail. The rail carries every note round the room.
  const slats: [number, number, number][] = [];
  for (let x = -5.95; x < 5.95; x += 0.085) if (Math.abs(x - HALL.x) > DOOR.half + 0.07) slats.push([x, -4.475, 0]);
  for (let z = -4.45; z < 6.5; z += 0.085) slats.push([-5.975, z, 1], [5.975, z, 1]);
  const slat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), matte("#6b452a"), slats.length);
  const m4 = new THREE.Matrix4();
  slats.forEach(([x, z], i) => slat.setMatrixAt(i, m4.makeTranslation(x, 0.55, z)));
  slat.receiveShadow = true;
  scene.add(slat);
  const quiet = new THREE.Color("#ffb765"), loud = new THREE.Color("#45ddcd");
  const rail = new THREE.MeshBasicMaterial({ color: quiet, toneMapped: false });
  const wash = glowing(paint(8, 128, (g) => {
    const f = g.createLinearGradient(0, 128, 0, 0);
    f.addColorStop(0, "rgba(255,255,255,.55)");
    f.addColorStop(0.3, "rgba(255,255,255,.17)");
    f.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 8, 128);
  }), 0.5);
  wash.color.copy(quiet);
  const line = (w: number, at: [number, number, number], turn = 0) => {
    const o = new THREE.Group();
    o.add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, 0.02), rail), box(w, 0.035, 0.075, walnut, [0, -0.03, 0]), plane(w, 1.1, wash, [0, 0.56, -0.028]));
    o.position.set(...at);
    o.rotation.y = turn;
    scene.add(o);
  };
  const leftRun = HALL.x - DOOR.half - 0.06 + 6;
  line(leftRun, [-6 + leftRun / 2, 1.145, -4.465]);
  line(6 - HALL.x - DOOR.half - 0.06, [(6 + HALL.x + DOOR.half + 0.06) / 2, 1.145, -4.465]);
  line(11.4, [-5.965, 1.145, 1.2], Math.PI / 2);
  line(11.4, [5.965, 1.145, 1.2], -Math.PI / 2);

  // Rug under the band.
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.5, 80), matte("#ffffff", {
    map: paint(1024, 1024, (g) => {
      g.fillStyle = "#0d3b40";
      g.fillRect(0, 0, 1024, 1024);
      for (const [radius, width, color] of [[494, 12, "#d59a3c"], [430, 40, "#0f6f6c"], [372, 5, "#d59a3c"], [250, 60, "#12555a"], [150, 5, "#d59a3c"], [80, 44, "#0f6f6c"]] as const) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        g.arc(512, 512, radius, 0, 7);
        g.stroke();
      }
      g.globalAlpha = 0.07;
      for (let i = 0; i < 1024; i += 4) {
        g.fillStyle = i % 8 ? "#000" : "#fff";
        g.fillRect(0, i, 1024, 2);
      }
    }),
  }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.35, 0.006, -1.9);
  rug.receiveShadow = true;
  scene.add(rug);

  const ceilingLamps: THREE.Mesh[] = [];
  const bulb = new THREE.MeshBasicMaterial({ color: "#ffe2b0", toneMapped: false });
  for (const [x, z, y] of [[-3.1, -0.4, 2.95], [0.35, -1.5, 3.1], [3.2, 0.3, 2.95]]) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std("#d99b35", 0.3, 1, { side: THREE.DoubleSide }));
    dome.position.set(x, y, z);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 14), bulb);
    lamp.position.set(x, y + 0.05, z);
    ceilingLamps.push(lamp);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: warmPool, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.set(x, y - 0.02, z);
    halo.scale.setScalar(1.1);
    scene.add(dome, lamp, halo, rod(0.006, 4 - y - 0.2, black, [x, (4 + y + 0.2) / 2, z]));
  }

  // Lamps. Each has a cut-off so none of them reaches the gallery.
  const ambient = new THREE.HemisphereLight("#cfeeea", "#7a5230", 0.75);
  scene.add(ambient);
  const spot = (color: string, power: number, at: [number, number, number], to: [number, number, number], angle: number, distance: number) => {
    const s = new THREE.SpotLight(color, power, distance, angle, 0.75, 1.5);
    s.position.set(...at);
    s.target.position.set(...to);
    scene.add(s, s.target);
    return s;
  };
  const key = spot("#ffdcb0", 95, [-1.2, 3.9, 4.6], [0.2, 0.3, -1.6], 0.95, 13);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  key.shadow.camera.near = 1;
  const drumLamp = spot("#ffc98a", 21, [0.35, 3.9, -1.0], [0.35, 0.6, -2.5], 0.72, 6);
  const lamps = [key, drumLamp];
  // The other two lamps are painted on the floor.
  const floorPools = [[-3.0, 0.2, "#45ddcd"], [3.3, 0.2, "#ff9a3c"]].map(([x, fz, color]) => {
    const p = plane(5.4, 5, glowing(warmPool, 0.3), [x as number, 0.004, fz as number], [-Math.PI / 2, 0, 0]);
    p.userData.color = new THREE.Color(color as string);
    scene.add(p);
    return p;
  });
  const warm = { color: lamps.map((s) => s.color.clone()), power: lamps.map((s) => s.intensity) };
  const party = { color: ["#2f7f88", "#35e6d3"].map((c) => new THREE.Color(c)), power: [34, 80] };

  // Beams for show lights.
  const beamPaint = paint(8, 256, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, "rgba(255,255,255,.55)");
    f.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 8, 256);
  });
  const beams = [["#45ddcd", -3.4], ["#ffbf57", -1.1], ["#45ddcd", 1.2], ["#ffbf57", 3.4]].map(([color, x], i) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.85, 4.6, 40, 1, true), glowing(beamPaint, 0));
    (cone.material as THREE.MeshBasicMaterial).color.set(color as string);
    (cone.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
    cone.geometry.translate(0, -2.3, 0);
    cone.position.set(x as number, 3.85, -3.4);
    cone.visible = false;
    cone.userData.i = i;
    scene.add(cone, rod(0.07, 0.2, black, [x as number, 3.88, -3.4]));
    return cone;
  });
  scene.add(rod(0.025, 8, black, [0, 3.95, -3.4], [0, 0, Math.PI / 2]));

  // The sign over the drums.
  const neon = words("Gnosis", "#d9fffa", 200, 500, "#2fe0cd");
  const sign = plane(0.62 * neon.ratio, 0.62, glowing(neon.map, 0.95), [0.35, 2.62, -4.47]);
  const signGlow = plane(3.6, 2.2, glowing(tealPool, 0.34), [0.35, 2.62, -4.485]);
  scene.add(signGlow, sign);

  /* ── Pictures ── */

  type Frame = { photo: Photo; group: THREE.Group; w: number; h: number; image: THREE.MeshBasicMaterial; light: THREE.MeshBasicMaterial; lit: number; gallery: boolean; sharp: boolean };
  const frames = new Map<string, Frame>();
  const targets: THREE.Object3D[] = [];
  const blank = paint(1, 1, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 1, 1);
  });
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const mat = new THREE.MeshBasicMaterial({ color: "#f5f3ec" });
  const hang = (photo: Photo, area: number, at: [number, number, number], turn: number, gallery: boolean, wood: THREE.Material) => {
    const h = Math.sqrt(area / photo.ratio), w = h * photo.ratio;
    const group = new THREE.Group();
    const image = new THREE.MeshBasicMaterial({ map: blank, color: gallery ? "#2c3a3c" : "#16282b", toneMapped: false });
    const light = glowing(warmPool, gallery ? 0 : 0.38);
    const rim = 0.075;
    group.add(plane(w + 1.5, h + 1.7, light, [0, 0.16, 0.004]));
    group.add(box(w + rim * 2 + 0.06, h + rim * 2 + 0.06, 0.05, wood, [0, 0, 0.03], undefined, 0.006), plane(w + rim * 2, h + rim * 2, mat, [0, 0, 0.0565]), plane(w, h, image, [0, 0, 0.0585]));
    // Picture lamp.
    if (at[1] > 2.5 || gallery) group.add(rod(0.016, Math.min(0.5, w * 0.5), brass, [0, h / 2 + 0.23, 0.17], [0, 0, Math.PI / 2]), rod(0.006, 0.17, brass, [0, h / 2 + 0.2, 0.1], [1.2, 0, 0]));
    const target = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.12), invisible);
    target.userData.photo = photo.id;
    target.userData.name = "Look closer";
    group.add(target);
    targets.push(target);
    group.position.set(...at);
    group.rotation.y = turn;
    group.traverse((o) => (o.castShadow = false));
    scene.add(moves(group));
    frames.set(photo.id, { photo, group, w, h, image, light, lit: 0, gallery, sharp: false });
  };
  ([[-4.75, 2.86], [-3.3, 2.86], [-4.03, 1.86], [-2.58, 1.86]] as const).forEach(([x, y], i) => hang(studioPhotos[i], 0.86, [x, y, -4.49], 0, false, walnut));

  /* Gallery: a long pale hall behind the arch. */
  const length = HALL.from - HALL.to + 0.3, middle = (HALL.from + 0.3 + HALL.to) / 2;
  const pale = new THREE.MeshLambertMaterial({ color: "#f1f3ee", emissive: "#d6d9d0", emissiveIntensity: 0.6 });
  const hallFloor = plane(HALL.half * 2, length, std("#ffffff", 0.36, 0, { map: planks(["#b98e5e", "#c39867", "#b18555", "#cba274"], [1.4, 6.5]), emissive: "#8a6a45", emissiveIntensity: 0.28 }), [HALL.x, 0.001, middle], [-Math.PI / 2, 0, 0]);
  scene.add(hallFloor, plane(HALL.half * 2, length, new THREE.MeshBasicMaterial({ color: "#0b3337" }), [HALL.x, HALL.height, middle], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) {
    scene.add(plane(length, HALL.height, pale, [HALL.x + s * HALL.half, HALL.height / 2, middle], [0, -s * Math.PI / 2, 0]));
    scene.add(box(0.03, 0.13, length, std("#0f4a4e", 0.7), [HALL.x + s * (HALL.half - 0.015), 0.065, middle]));
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, length - 0.8), new THREE.MeshBasicMaterial({ color: "#fff3da", toneMapped: false }));
    strip.position.set(HALL.x + s * 1.35, HALL.height - 0.015, middle);
    scene.add(strip);
  }
  scene.add(plane(HALL.half * 2, HALL.height, std("#114a4f", 0.95, 0, { emissive: "#0c3a3e", emissiveIntensity: 0.7 }), [HALL.x, HALL.height / 2, HALL.to], [0, 0, 0]));
  // The back of the arch wall, seen when you turn round.
  const inside = new THREE.Mesh(new THREE.ShapeGeometry((() => {
    const s = new THREE.Shape();
    const x0 = HALL.x - HALL.half, x1 = HALL.x + HALL.half;
    s.moveTo(x0, 0);
    s.lineTo(HALL.x - DOOR.half, 0);
    s.lineTo(HALL.x - DOOR.half, spring);
    s.absarc(HALL.x, spring, DOOR.half, Math.PI, 0, true);
    s.lineTo(HALL.x + DOOR.half, 0);
    s.lineTo(x1, 0);
    s.lineTo(x1, HALL.height);
    s.lineTo(x0, HALL.height);
    return s;
  })(), 40), new THREE.MeshLambertMaterial({ color: "#f1f3ee", emissive: "#d6d9d0", emissiveIntensity: 0.6, side: THREE.DoubleSide }));
  inside.position.z = -4.91;
  scene.add(inside);

  const dark = std("#123a3f", 0.5);
  const stops: { z: number; photo: Photo }[] = [];
  let z = -7.2;
  for (const group of walls) {
    const title = words(group.title, "#0b4b4e", 130, 600);
    for (const s of [-1, 1]) scene.add(plane(0.62 * title.ratio, 0.62, new THREE.MeshBasicMaterial({ map: title.map, transparent: true, toneMapped: false }), [HALL.x + s * (HALL.half - 0.012), 2.78, z - 1.85], [0, -s * Math.PI / 2, 0]));
    group.photos.forEach((photo, i) => {
      const s = i % 2 ? 1 : -1;
      const at = z - Math.floor(i / 2) * 1.85;
      hang(photo, photo.ratio < 1 ? 0.98 : 1.06, [HALL.x + s * (HALL.half - 0.01), 1.58, at], -s * Math.PI / 2, true, dark);
      stops.push({ z: at, photo });
    });
    z -= 1.85 * 3 + 0.45;
  }
  hang(finale, 4.6, [HALL.x, 1.95, HALL.to + 0.01], 0, true, brass);
  for (const bz of [-12.3, -24.3]) {
    scene.add(box(0.5, 0.07, 1.7, walnut, [HALL.x, 0.43, bz], undefined, 0.02));
    for (const dz of [-0.6, 0.6]) scene.add(box(0.4, 0.4, 0.06, dark, [HALL.x, 0.2, bz + dz]));
    scene.add(plane(1.3, 2.6, new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.42, depthWrite: false }), [HALL.x, 0.006, bz], [-Math.PI / 2, 0, 0]));
  }

  /* ── Furniture and instruments ── */

  const grille = std("#ffffff", 1, 0, { map: paint(128, 128, (g) => {
    g.fillStyle = "#16292c";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#2c4a4d";
    for (let y = 0; y < 128; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < 128; x += 8) g.fillRect(x, y, 4, 4);
  }, [5, 4]) });
  const amp = (w: number, h: number, at: [number, number, number], turn: number) => {
    const a = new THREE.Group();
    a.add(box(w, h, 0.28, std("#0f2a2d", 0.8), [0, h / 2 + 0.03, 0], undefined, 0.02), plane(w - 0.07, h - 0.17, grille, [0, h / 2 - 0.02, 0.1412]), box(w - 0.07, 0.07, 0.01, brass, [0, h - 0.045, 0.14]));
    for (let i = 0; i < 6; i++) a.add(rod(0.011, 0.02, black, [(i - 2.5) * 0.062, h - 0.045, 0.152], [Math.PI / 2, 0, 0]));
    a.position.set(...at);
    a.rotation.y = turn;
    scene.add(a);
  };
  amp(0.62, 0.56, [-2.45, 0, -3.95], 0.12);
  amp(0.6, 0.86, [5.3, 0, -1.55], -0.75);

  // Low shelf of records on the left, and plants.
  const shelf = new THREE.Group();
  shelf.add(box(1.9, 0.04, 0.4, walnut, [0, 0.62, 0]), box(1.9, 0.04, 0.4, walnut, [0, 0.12, 0]));
  for (const x of [-0.93, 0, 0.93]) shelf.add(box(0.04, 0.6, 0.4, walnut, [x, 0.33, 0]));
  const sleeves = ["#0f6f6c", "#d59a3c", "#e9e3d2", "#123a3f", "#8c4a2a", "#45a79d"].map((c) => std(c, 0.8));
  for (let i = 0; i < 52; i++) shelf.add(box(0.022, 0.38 - (i % 4) * 0.008, 0.33, sleeves[(i * 7) % 6], [-0.88 + i * 0.0335 + (i > 25 ? 0.04 : 0), 0.335, 0.02], [0, 0, i % 9 === 0 ? 0.05 : 0]));
  shelf.add(box(0.46, 0.09, 0.36, black, [-0.45, 0.69, 0], undefined, 0.012), rod(0.155, 0.012, std("#0a0f10", 0.3), [-0.5, 0.745, 0], undefined, 0.155, 48), rod(0.05, 0.004, std("#f8bb4d"), [-0.5, 0.753, 0], undefined, 0.05, 32));
  shelf.position.set(-5.7, 0, 0.35);
  shelf.rotation.y = Math.PI / 2;
  scene.add(shelf);
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(0.09, 0.12, 0.075, 0.33, 0, 0.5);
  leaf.bezierCurveTo(-0.075, 0.33, -0.09, 0.12, 0, 0);
  const plant = (x: number, pz: number, size: number) => {
    const p = new THREE.Group();
    const blade = new THREE.ShapeGeometry(leaf, 10);
    const pos = blade.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, -((pos.getY(i) * 1.5) ** 2) * 0.42 + Math.abs(pos.getX(i)) * 0.35);
    blade.computeVertexNormals();
    const green = [std("#2f7d5b", 0.6, 0, { side: THREE.DoubleSide }), std("#1f6a55", 0.6, 0, { side: THREE.DoubleSide })];
    for (let i = 0; i < 17; i++) {
      const b = new THREE.Mesh(blade, green[i % 2]);
      b.rotation.set(0.16 + (i % 5) * 0.17, i * 2.4, 0, "YXZ");
      b.scale.setScalar(1.55 - (i % 5) * 0.12);
      b.position.y = 0.36;
      b.castShadow = true;
      p.add(b);
    }
    p.add(rod(0.17, 0.38, std("#e9e3d2", 0.7), [0, 0.19, 0], undefined, 0.21, 36), rod(0.19, 0.01, std("#2a1a10", 1), [0, 0.375, 0]));
    p.position.set(x, 0, pz);
    p.scale.setScalar(size);
    scene.add(p);
  };
  plant(-5.35, -3.8, 1.25);
  plant(5.55, -3.95, 1);
  plant(-5.4, 1.95, 0.8);

  // Sound panels on the right wall.
  [[1.9, -2.6, 0.5], [2.75, -1.75, 0.36], [2.0, -0.85, 0.62], [2.95, 0.1, 0.42], [2.05, 0.85, 0.36]].forEach(([y, pz, radius], i) => scene.add(rod(radius, 0.07, std(["#0f6f6c", "#d59a3c", "#1b5f64", "#0f6f6c", "#e9dfc8"][i], 1), [5.96, y, pz], [0, 0, Math.PI / 2], radius, 56)));

  // The light switch, beside the arch.
  const knob = moves(box(0.05, 0.075, 0.03, brass, [0, 0.015, 0.02], [0.35, 0, 0], 0.006));
  const switcher = new THREE.Group();
  const switchHit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.2), invisible);
  switchHit.userData.lights = true;
  switcher.add(box(0.13, 0.2, 0.02, std("#f1ead9", 0.5), undefined, undefined, 0.008), knob, switchHit);
  switcher.position.set(3.08, 1.42, -4.48);
  scene.add(switcher);
  targets.push(switchHit);

  const band = buildInstruments();
  const spots: Record<InstrumentId, { at: [number, number]; turn: number; scale?: number; up?: number; eye: [number, number, number]; look: [number, number, number] }> = {
    piano: { at: [-3.25, 0.15], turn: 0.42, eye: [0.05, 1.62, 1.5], look: [0, 0.8, -0.35] },
    drums: { at: [0.35, -2.35], turn: 0, up: 0.16, eye: [0.35, 1.75, 2.35], look: [0, 0.68, 0] },
    electric: { at: [-1.72, -3.25], turn: 0.1, eye: [0.1, 1.15, 1.75], look: [0, 0.8, 0] },
    bass: { at: [4.5, -0.95], turn: -0.6, eye: [-0.5, 1.2, 1.95], look: [0, 0.86, 0] },
    acoustic: { at: [3.75, 0.45], turn: -0.5, eye: [0.1, 1.15, 1.75], look: [0, 0.8, 0] },
    sax: { at: [-1.3, 1.0], turn: 0.25, eye: [0.35, 1.1, 1.65], look: [0.03, 0.72, 0] },
    trumpet: { at: [1.8, 0.25], turn: -0.2, eye: [0.2, 1.25, 1.35], look: [0, 0.86, 0] },
    mic: { at: [1.02, 0.95], turn: -0.1, eye: [0.25, 1.62, 1.2], look: [0, 1.32, 0] },
  };
  const riser = rod(1.42, 0.16, std("#0c3034", 0.7), [0.35, 0.08, -2.5], undefined, 1.42, 80);
  scene.add(riser, new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.012, 8, 100).rotateX(Math.PI / 2).translate(0.35, 0.155, -2.5), rail));
  const zones: THREE.Mesh[] = [];
  for (const { id, name } of INSTRUMENTS) {
    const s = spots[id], g = band[id].group;
    g.position.set(s.at[0], s.up ?? 0, s.at[1]);
    g.rotation.y = s.turn;
    const [w, h, d, y] = band[id].size;
    const zone = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), invisible);
    zone.position.set(0, y, id === "piano" ? -0.75 : 0);
    zone.userData = { instrument: id, name };
    g.add(zone);
    zones.push(zone);
    scene.add(moves(g));
    // A soft shadow where it touches the floor.
    const touch = plane(w * 1.35, d * 1.35, new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.5, depthWrite: false }), [0, 0.012, zone.position.z], [-Math.PI / 2, 0, 0]);
    g.add(touch);
  }
  const doorHit = new THREE.Mesh(new THREE.BoxGeometry(DOOR.half * 2, DOOR.height, 0.3), invisible);
  doorHit.position.set(HALL.x, DOOR.height / 2, -4.6);
  doorHit.userData = { door: true };
  scene.add(doorHit);
  targets.push(doorHit, ...zones);
  const over = words("Gallery", "#ffd88f", 150, 600);
  scene.add(plane(0.36 * over.ratio, 0.36, glowing(over.map, 1), [HALL.x, DOOR.height + 0.34, -4.47]), plane(2.4, 1.3, glowing(warmPool, 0.2), [HALL.x, DOOR.height + 0.34, -4.485]));
  // Gallery light spilling through the arch.
  scene.add(plane(2.6, 3.4, glowing(warmPool, 0.42), [HALL.x - 0.1, 0.014, -3.6], [-Math.PI / 2, 0, 0]));

  compact(scene);

  /* ── Loading pictures, a little at a time ── */

  let gone = false;
  const arrived: { frame: Frame; map: THREE.Texture }[] = [];
  const loader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY" });
  async function load(frame: Frame, size: "s" | "l") {
    const bitmap = await loader.loadAsync(`/gallery/${frame.photo.id}-${size}.webp`);
    if (gone) return bitmap.close();
    const map = new THREE.Texture(bitmap);
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = 8;
    map.needsUpdate = true;
    arrived.push({ frame, map });
    wake();
  }
  /** Hands one picture to the graphics card. Called between frames, so none of them stutters. */
  function develop() {
    const next = arrived.shift();
    if (!next) return;
    renderer.initTexture(next.map);
    if (next.frame.image.map !== blank) next.frame.image.map?.dispose();
    next.frame.image.map = next.map;
    if (!next.frame.gallery) next.frame.image.color.set("#ffffff");
  }
  const pictures = (async () => {
    const order = start.at === "gallery" ? [...hall, ...studioPhotos] : [...studioPhotos, ...hall];
    for (let i = 0; i < order.length && !gone; i += 3) await Promise.allSettled(order.slice(i, i + 3).map((p) => load(frames.get(p.id)!, "s")));
  })();
  const sharpen = (id: string) => {
    const frame = frames.get(id);
    if (!frame || frame.sharp) return;
    frame.sharp = true;
    void pictures.then(() => (gone ? undefined : load(frame, "l"))).catch(() => (frame.sharp = false));
  };

  /* ── Camera ── */

  let place: Place = start;
  let along = 0, alongTo = 0; // how far down the hall, 0 to 1
  let turn = 0, turnTo = 0; // drag to look round
  let px = 0, py = 0, mx = 0, my = 0; // pointer, eased
  let tall = false;
  const eye = V(0, 1.7, 7.2), look = V(0, 1.3, -2);
  let move: { from: THREE.Vector3; path: THREE.CatmullRomCurve3; looks: THREE.CatmullRomCurve3; t: number; seconds: number } | null = null;

  function view(p: Place, outEye: THREE.Vector3, outLook: THREE.Vector3) {
    if (p.at === "studio") {
      const pan = turn * (tall ? 1 : 0.45);
      outEye.set(pan * 2.1 + mx * 0.35, 1.66 - my * 0.15, tall ? 6.6 : 5.95);
      outLook.set(pan * (tall ? 4.6 : 3) + mx * 0.5, 1.3 - my * 0.1, -2.2);
    } else if (p.at === "instrument") {
      const s = spots[p.id], g = band[p.id].group;
      const far = tall ? 1.35 : 1;
      outEye.set(...s.eye).applyAxisAngle(V(0, 1, 0), turn * 0.6);
      outLook.set(...s.look);
      outEye.sub(outLook).multiplyScalar(far).add(outLook);
      g.localToWorld(outEye);
      g.localToWorld(outLook);
      outEye.x += mx * 0.1;
      outEye.y -= my * 0.07;
    } else if (p.at === "gallery") {
      const at = THREE.MathUtils.lerp(-5.9, HALL.to + HALL.stop, along);
      const yaw = turn * 1.5 + mx * 0.32;
      outEye.set(HALL.x, 1.62, at);
      outLook.set(HALL.x + Math.sin(yaw) * 5, 1.6 - my * 0.25, at - Math.cos(yaw) * 5);
    } else {
      const f = frames.get(p.id)!;
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const away = Math.max((f.h + 0.62) / 2 / half, (f.w + (tall ? 0.24 : 0.7)) / 2 / (half * camera.aspect));
      const level = tall ? -0.05 : f.h * 0.06;
      outLook.set(0, level, 0);
      outEye.set(mx * 0.12, level - my * 0.08, Math.min(away, f.photo === finale ? 6 : 4.9));
      f.group.localToWorld(outLook);
      f.group.localToWorld(outEye);
    }
  }
  const inHall = (p: Place) => p.at === "gallery" || (p.at === "photo" && !!frames.get(p.id)?.gallery);

  const a = V(0, 0, 0), b = V(0, 0, 0);
  function go(to: Place) {
    if (to.at === "photo" && !frames.has(to.id)) to = { at: "gallery" };
    const from = place;
    place = to;
    turn = turnTo = 0;
    if (to.at === "photo") {
      const stop = stops.find((s) => s.photo.id === to.id);
      if (stop || to.id === finale.id) along = alongTo = stop ? THREE.MathUtils.clamp(((stop.z + 1.6) + 5.9) / (HALL.to + HALL.stop + 5.9), 0, 1) : 1;
      sharpen(to.id);
    }
    if (to.at === "gallery" && !inHall(from)) along = alongTo = 0;
    on.onPlace(to);
    on.onHover(null, 0, 0);
    view(to, a, b);
    if (still) {
      eye.copy(a);
      look.copy(b);
      move = null;
      return wake();
    }
    const steps = [eye.clone()], looks = [look.clone()];
    if (inHall(from) !== inHall(to)) {
      // Walk through the arch, not through the wall.
      const near = V(HALL.x, 1.65, -3.1), far = V(HALL.x, 1.62, -5.4);
      const into = inHall(to);
      steps.push(...(into ? [near, far] : [far, near]));
      looks.push(...(into ? [V(HALL.x, 1.6, -9), V(HALL.x, 1.6, -11)] : [V(HALL.x - 0.4, 1.6, -1), V(1.4, 1.5, 0.5)]));
    }
    steps.push(a.clone());
    looks.push(b.clone());
    const path = new THREE.CatmullRomCurve3(steps, false, "centripetal");
    move = { from: eye.clone(), path, looks: new THREE.CatmullRomCurve3(looks, false, "centripetal"), t: 0, seconds: THREE.MathUtils.clamp(0.75 + path.getLength() * 0.17, 0.9, 3.4) };
    wake();
  }

  /* ── Playing ── */

  type Cue = { at: number; id: InstrumentId; note: number; len: number; vel: number };
  let cues: Cue[] = [];
  const until = new Map<InstrumentId, number>();
  let clock = 0, energy = 0, show = false, showLevel = 0;
  const waves = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96), new THREE.MeshBasicMaterial({ color: "#45ddcd", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return { m, t: 1 };
  });
  let nextWave = 0;
  function hit(id: InstrumentId, note: number, len: number, vel: number) {
    band[id].strike(note, len, vel);
    energy = Math.min(1, energy + 0.45 * vel);
    const w = waves[nextWave++ % waves.length], [x, wz] = spots[id].at;
    w.m.position.set(x, 0.02 + (id === "drums" ? 0.16 : 0), wz - (id === "piano" ? 0.5 : 0));
    w.t = 0;
  }
  function play(id: InstrumentId) {
    cues = cues.filter((c) => c.id !== id);
    let end = 0;
    for (const { at, note, len, vel = 1 } of PHRASES[id]) {
      sound(id, note, at * BEAT, len * BEAT, vel);
      cues.push({ at: clock + at * BEAT, id, note, len: len * BEAT, vel });
      end = Math.max(end, (at + len) * BEAT);
    }
    until.set(id, clock + end);
    on.onPlay(id, true);
    wake();
  }

  function setShow(value: boolean) {
    show = value;
    knob.rotation.x = value ? -0.35 : 0.35;
    on.onLights(value);
    wake();
  }

  /* ── The loop: draws only while something moves ── */

  let raf = 0, last = 0, idle = 0, beat = 0, slow = 0, counted = 0;
  let ratio = Math.min(devicePixelRatio, 1.75);
  const mixColor = new THREE.Color();
  function frame(now: number) {
    raf = 0;
    const real = (now - last) / 1000;
    const dt = Math.min(0.05, last ? real : 0.016);
    last = now;
    clock += last && real < 1 ? Math.min(real, 0.25) || 0.016 : 0.016;
    let busy = false;

    // Drop the resolution a step if this machine cannot keep up.
    if (real > 0 && real < 0.2 && !arrived.length && clock > 3) {
      counted++;
      if (real > 0.024) slow++;
      if (counted >= 36) {
        if (slow > 12 && ratio > 0.8) {
          ratio = Math.max(0.75, ratio * 0.8);
          size();
        }
        counted = slow = 0;
      }
    }

    if (arrived.length) {
      busy = true;
      if (++beat % 4 === 0) develop();
    }
    for (const c of cues) if (c.at <= clock) hit(c.id, c.note, c.len, c.vel);
    cues = cues.filter((c) => c.at > clock);
    busy ||= cues.length > 0;
    until.forEach((t, id) => {
      busy = true;
      if (t <= clock) {
        until.delete(id);
        on.onPlay(id, false);
      }
    });
    for (const { id } of INSTRUMENTS) busy = band[id].tick(dt) || busy;

    energy *= Math.exp(-dt * 2.6);
    if (energy > 0.004) busy = true;
    rail.color.copy(quiet).lerp(loud, Math.min(1, energy * 1.4));
    wash.color.copy(rail.color);
    wash.opacity = 0.5 + energy * 0.5;
    (signGlow.material as THREE.MeshBasicMaterial).opacity = 0.34 + energy * 0.4;
    for (const w of waves) {
      if (w.t >= 1) continue;
      w.t = Math.min(1, w.t + dt / 1.3);
      w.m.visible = w.t < 1;
      w.m.scale.setScalar(0.35 + (1 - (1 - w.t) ** 2) * 2.1);
      (w.m.material as THREE.MeshBasicMaterial).opacity = 0.38 * (1 - w.t) ** 1.6;
      busy = true;
    }

    const wanted = show ? 1 : 0;
    if (Math.abs(showLevel - wanted) > 0.002) {
      showLevel += (wanted - showLevel) * Math.min(1, dt * 4);
      busy = true;
    } else showLevel = wanted;
    lamps.forEach((s, i) => {
      s.color.copy(warm.color[i]).lerp(party.color[i], showLevel);
      s.intensity = THREE.MathUtils.lerp(warm.power[i], party.power[i], showLevel) * (i ? 1 + energy * 0.7 : 1);
    });
    for (const p of floorPools) {
      const m = p.material as THREE.MeshBasicMaterial;
      m.color.set("#ffffff").lerp(p.userData.color, showLevel);
      m.opacity = 0.3 + showLevel * 0.25 + energy * 0.2;
    }
    ambient.intensity = THREE.MathUtils.lerp(0.75, 0.2, showLevel);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.34, 0.15, showLevel);
    plaster.color.set("#12484e").lerp(mixColor.set("#0a2d33"), showLevel);
    bulb.color.set("#ffe2b0").lerp(mixColor.set("#3a2a16"), showLevel * 0.85);
    const swing = still ? 0 : 1;
    for (const c of beams) {
      c.visible = showLevel > 0.01 && !inHall(place);
      (c.material as THREE.MeshBasicMaterial).opacity = showLevel * (0.4 + energy * 0.35);
      c.rotation.set(0.32 + Math.sin(clock * 0.7 + c.userData.i) * 0.14 * swing, 0, Math.sin(clock * 0.5 + c.userData.i * 1.9) * 0.34 * swing);
    }
    if (show && !still && !inHall(place)) busy = true;

    const follow = still ? 1 : 1 - Math.exp(-dt * 5);
    mx += (px - mx) * follow;
    my += (py - my) * follow;
    turn += (turnTo - turn) * (still ? 1 : 1 - Math.exp(-dt * 8));
    along += (alongTo - along) * follow;
    if (Math.abs(px - mx) + Math.abs(py - my) + Math.abs(turnTo - turn) > 0.002 || Math.abs(alongTo - along) > 0.0002) busy = true;

    if (move) {
      move.t = Math.min(1, move.t + dt / move.seconds);
      const e = ease(move.t);
      move.path.getPointAt(e, eye);
      move.looks.getPoint(e, look);
      // Meet the live view at the end, wherever the pointer has gone since.
      view(place, a, b);
      const land = THREE.MathUtils.smoothstep(e, 0.7, 1);
      eye.lerp(a, land);
      look.lerp(b, land);
      if (move.t >= 1) move = null;
      busy = true;
    } else {
      view(place, a, b);
      eye.copy(a);
      look.copy(b);
    }
    camera.position.copy(eye);
    camera.lookAt(look);

    // Most of the hall is hidden behind the wall until you walk in.
    for (const f of frames.values()) if (f.gallery) f.group.visible = eye.z < -2.2 || (f.group.position.z > -16.5 && f.group.position.x > HALL.x) || f.photo === finale;
    // Each picture lights up as you come near it.
    for (const f of frames.values()) {
      if (!f.gallery || f.image.map === blank) continue;
      const near = f.photo === finale ? eye.z < -18 : Math.abs(f.group.position.z - eye.z + 1.2) < 4.6;
      const goal = near && inHall(place) ? 1 : 0.32;
      if (Math.abs(f.lit - goal) > 0.004) {
        f.lit += (goal - f.lit) * (still ? 1 : Math.min(1, dt * 2.6));
        busy = true;
      }
      f.image.color.setScalar(0.22 + f.lit * 0.78);
      f.light.opacity = f.lit * 0.5;
      f.group.scale.setScalar(0.94 + f.lit * 0.06);
    }

    renderer.render(scene, camera);
    idle = busy ? 0 : idle + 1;
    if (idle < 3) wake();
    else last = 0;
  }
  function wake() {
    if (!raf && !gone && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    tall = w / h < 0.9;
    camera.fov = tall ? 58 : w / h < 1.35 ? 54 : 46;
    // Everything sits a little high, clear of the controls along the bottom.
    camera.setViewOffset(w, h, 0, h * (tall ? 0.09 : 0.06), w, h);
    camera.updateProjectionMatrix();
    idle = 0;
    wake();
  }

  /* ── Pointer, wheel ── */

  const caster = new THREE.Raycaster(), at = new THREE.Vector2();
  const cast = (e: PointerEvent, list: THREE.Object3D[]) => {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    camera.updateMatrixWorld();
    caster.setFromCamera(at, camera);
    return caster.intersectObjects(list, true);
  };
  /** What a click here would do. Up close, the instrument's own parts come first. */
  function find(e: PointerEvent): { name: string; run: () => void } | null {
    if (place.at === "instrument") {
      const id = place.id, tool: Instrument = band[id];
      const hits = cast(e, [tool.group]).filter((h) => !h.object.userData.instrument);
      if (tool.pick) {
        for (const h of hits.slice(0, 4)) {
          const note = tool.pick(h);
          if (note === null) continue;
          return { name: "", run: () => {
            sound(id, note, 0, id === "piano" ? 0.9 : 1.4);
            hit(id, note, 0.25, 1);
            wake();
          } };
        }
      }
      if (hits.length) return { name: "", run: () => play(id) };
    }
    const seen = cast(e, targets).find((h) => !(place.at === "photo" && h.object.userData.photo === place.id))?.object.userData;
    if (!seen) return null;
    if (seen.lights) return { name: show ? "Warm lights" : "Show lights", run: () => setShow(!show) };
    if (seen.door) return inHall(place) ? { name: "Back to the studio", run: () => go({ at: "studio" }) } : { name: "Walk into the gallery", run: () => go({ at: "gallery" }) };
    if (seen.photo) return { name: seen.name, run: () => go({ at: "photo", id: seen.photo }) };
    if (seen.instrument) {
      if (inHall(place)) return null;
      return { name: seen.name, run: () => {
        play(seen.instrument);
        if (place.at !== "instrument" || place.id !== seen.instrument) go({ at: "instrument", id: seen.instrument });
      } };
    }
    return null;
  }

  let down: { x: number; y: number; turn: number; along: number; moved: boolean } | null = null;
  const press = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, turn: turnTo, along: alongTo, moved: false };
    canvas.setPointerCapture(e.pointerId);
  };
  const drag = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    if (e.pointerType === "mouse") {
      px = ((e.clientX - r.left) / r.width) * 2 - 1;
      py = ((e.clientY - r.top) / r.height) * 2 - 1;
    }
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 7) down.moved = true;
      if (down.moved) {
        turnTo = THREE.MathUtils.clamp(down.turn - (dx / r.width) * (tall ? 1.5 : 1.1), -1, 1);
        if (place.at === "gallery") alongTo = THREE.MathUtils.clamp(down.along + (dy / r.height) * 0.42, 0, 1);
        on.onHover(null, 0, 0);
      }
    } else if (e.pointerType === "mouse" && !move) {
      const found = find(e);
      canvas.style.cursor = found ? "pointer" : "grab";
      on.onHover(found?.name || null, e.clientX - r.left, e.clientY - r.top);
    }
    wake();
  };
  const release = (e: PointerEvent) => {
    const tap = down && !down.moved;
    down = null;
    if (tap) find(e)?.run();
  };
  const leave = () => {
    px = py = 0;
    down = null;
    on.onHover(null, 0, 0);
    wake();
  };
  const wheel = (e: WheelEvent) => {
    if (place.at !== "gallery" || e.ctrlKey) return;
    e.preventDefault();
    walk(THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? 24 : 1), -160, 160) / 2600);
  };
  function walk(by: number) {
    alongTo = THREE.MathUtils.clamp(alongTo + by, 0, 1);
    wake();
  }
  const visible = () => {
    last = 0;
    wake();
  };

  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", leave);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("wheel", wheel, { passive: false });
  document.addEventListener("visibilitychange", visible);
  const sizer = new ResizeObserver(size);
  sizer.observe(canvas);
  size();

  view(place, eye, look);
  if (!still && start.at === "studio") {
    // Arrive: drift in from further back.
    eye.set(-1.6, 2.5, 7.4);
    look.set(0.6, 1.9, -3);
    camera.position.copy(eye);
  }
  void renderer.compileAsync(scene, camera).then(() => {
    if (gone) return;
    on.onReady();
    go(start);
    if (move && start.at === "studio") move.seconds = 2.4;
  });

  return {
    go,
    play,
    walk,
    setShow,
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      sizer.disconnect();
      document.removeEventListener("visibilitychange", visible);
      for (const [type, fn] of [["pointerdown", press], ["pointermove", drag], ["pointerup", release], ["pointercancel", leave], ["pointerleave", leave], ["wheel", wheel]] as const) canvas.removeEventListener(type, fn as EventListener);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of m.material ? [m.material].flat() : []) {
          (x as THREE.MeshStandardMaterial).map?.dispose();
          x.dispose();
        }
      });
      surroundings.dispose();
      renderer.dispose();
    },
  };
}
