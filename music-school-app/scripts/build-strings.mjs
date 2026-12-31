// Turns the line drawings in components/instrument-art.tsx into the string
// shapes the homepage animates (public/strings.bin). Run from music-school-app:
//   node scripts/build-strings.mjs
//
// File layout, per instrument: STRINGS x [z int8, accent uint8], then
// STRINGS x POINTS x [x int16, y int16], with -1..1 stored as -32767..32767.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const require = createRequire(path.join(root, "package.json"));
const ts = require("typescript");
const { renderToStaticMarkup } = require("react-dom/server");
const { createElement, Fragment } = require("react");

function load(file) {
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mod = { exports: {} };
  new Function("module", "exports", "require", js)(mod, mod.exports, require);
  return mod.exports;
}

const { instrumentArt } = load("components/instrument-art.tsx");
const { STRINGS, POINTS, SHAPES } = load("lib/strings/format.ts");

/* ── flattening: every SVG shape becomes lists of points ── */

const cubic = (p, t) => {
  const u = 1 - t;
  return [0, 1].map((a) => u * u * u * p[0][a] + 3 * u * u * t * p[1][a] + 3 * u * t * t * p[2][a] + t * t * t * p[3][a]);
};

function arc([x1, y1], rx, ry, large, sweep, [x2, y2]) {
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const grow = Math.max(1, Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2));
  rx *= grow; ry *= grow;
  const den = rx * rx * dy * dy + ry * ry * dx * dx;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - den) / den));
  const cx = (k * rx * dy) / ry, cy = (-k * ry * dx) / rx;
  const a0 = Math.atan2((dy - cy) / ry, (dx - cx) / rx);
  let da = Math.atan2((-dy - cy) / ry, (-dx - cx) / rx) - a0;
  if (sweep && da < 0) da += 2 * Math.PI;
  if (!sweep && da > 0) da -= 2 * Math.PI;
  const mx = cx + (x1 + x2) / 2, my = cy + (y1 + y2) / 2;
  return Array.from({ length: 32 }, (_, i) => a0 + (da * (i + 1)) / 32).map((a) => [mx + rx * Math.cos(a), my + ry * Math.sin(a)]);
}

function flatten(d) {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  const out = [];
  let i = 0, cmd = "", pen = [0, 0], start = [0, 0], line = null;
  const n = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const point = () => { const x = n(), y = n(); return rel ? [pen[0] + x, pen[1] + y] : [x, y]; };
    switch (cmd.toUpperCase()) {
      case "M": pen = start = point(); out.push((line = [pen])); cmd = rel ? "l" : "L"; break;
      case "L": pen = point(); line.push(pen); break;
      case "H": { const x = n(); pen = [rel ? pen[0] + x : x, pen[1]]; line.push(pen); break; }
      case "V": { const y = n(); pen = [pen[0], rel ? pen[1] + y : y]; line.push(pen); break; }
      case "C": { const p = [pen, point(), point(), point()]; for (let s = 1; s <= 24; s++) line.push(cubic(p, s / 24)); pen = p[3]; break; }
      case "A": { const rx = n(), ry = n(); n(); const large = n(), sweep = n(), to = point(); line.push(...arc(pen, rx, ry, large, sweep, to)); pen = to; break; }
      case "Z": line.push(start); pen = start; break;
      default: throw new Error(`Path command ${cmd} is not supported: ${d}`);
    }
  }
  return out;
}

function ellipse(cx, cy, rx, ry) {
  return [Array.from({ length: 49 }, (_, i) => (i / 48) * 2 * Math.PI + Math.PI).map((a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)])];
}

function shapeLines(tag, a) {
  const v = (k) => Number(a[k] ?? 0);
  if (tag === "path") return flatten(a.d);
  if (tag === "line") return [[[v("x1"), v("y1")], [v("x2"), v("y2")]]];
  if (tag === "circle") return ellipse(v("cx"), v("cy"), v("r"), v("r"));
  if (tag === "ellipse") return ellipse(v("cx"), v("cy"), v("rx"), v("ry"));
  if (tag === "rect") {
    const x = v("x"), y = v("y"), w = v("width"), h = v("height"), r = Math.min(v("rx"), w / 2, h / 2);
    if (!r) return flatten(`M${x} ${y} h${w} v${h} h${-w} Z`);
    return flatten(`M${x + r} ${y} h${w - 2 * r} a${r} ${r} 0 0 1 ${r} ${r} v${h - 2 * r} a${r} ${r} 0 0 1 ${-r} ${r} h${2 * r - w} a${r} ${r} 0 0 1 ${-r} ${-r} v${2 * r - h} a${r} ${r} 0 0 1 ${r} ${-r} Z`);
  }
  return [];
}

function transformer(text = "") {
  const steps = [...text.matchAll(/(\w+)\(([^)]*)\)/g)].map(([, name, args]) => {
    const [a, b = 0, c = 0] = args.split(/[\s,]+/).map(Number);
    if (name === "translate") return ([x, y]) => [x + a, y + b];
    if (name === "scale") return ([x, y]) => [x * a, y * a];
    if (name === "rotate") {
      const r = (a * Math.PI) / 180;
      return ([x, y]) => [b + (x - b) * Math.cos(r) - (y - c) * Math.sin(r), c + (x - b) * Math.sin(r) + (y - c) * Math.cos(r)];
    }
    throw new Error(`Transform ${name} is not supported`);
  });
  return (p) => steps.reduceRight((q, f) => f(q), p);
}

function collect(parts) {
  const lines = [];
  parts.forEach((part, depth) => {
    const html = renderToStaticMarkup(createElement(Fragment, null, part.el));
    const stack = [{ map: (p) => p, stroke: "" }];
    for (const [, close, tag, attrs, self] of html.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
      if (close) { if (tag === "g") stack.pop(); continue; }
      const a = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
      const up = stack.at(-1), own = transformer(a.transform);
      const here = { map: (p) => up.map(own(p)), stroke: a.stroke ?? up.stroke };
      if (tag === "g" && !self) { stack.push(here); continue; }
      for (const pts of shapeLines(tag, a)) lines.push({ pts: pts.map(here.map), accent: here.stroke.includes("--primary"), depth });
    }
  });
  return lines;
}

/* ── sharing the strings out ── */

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengthOf = (pts) => pts.reduce((sum, p, i) => (i ? sum + dist(p, pts[i - 1]) : 0), 0);

function sample(pts, from, to) {
  const total = lengthOf(pts);
  const out = [];
  let i = 1, walked = 0;
  for (let k = 0; k < POINTS; k++) {
    const want = total * (from + ((to - from) * k) / (POINTS - 1));
    while (i < pts.length - 1 && walked + dist(pts[i - 1], pts[i]) < want) walked += dist(pts[i - 1], pts[i++]);
    const t = Math.min(1, (want - walked) / (dist(pts[i - 1], pts[i]) || 1));
    out.push([0, 1].map((a) => pts[i - 1][a] + (pts[i][a] - pts[i - 1][a]) * t));
  }
  return out;
}

function strings(parts) {
  const lines = collect(parts);
  const all = lines.flatMap((l) => l.pts);
  const [xs, ys] = [0, 1].map((a) => all.map((p) => p[a]));
  const mid = [xs, ys].map((v) => (Math.min(...v) + Math.max(...v)) / 2);
  const half = Math.max(...[xs, ys].map((v) => (Math.max(...v) - Math.min(...v)) / 2));
  const deepest = parts.length - 1 || 1;
  const pieces = lines.map((l) => {
    const pts = l.pts.map(([x, y]) => [(x - mid[0]) / half, (mid[1] - y) / half]);
    return { pts, accent: l.accent, length: lengthOf(pts), z: 0.08 + (0.12 * l.depth) / deepest, n: 1 };
  });
  if (pieces.length > STRINGS) throw new Error(`${pieces.length} lines need more than ${STRINGS} strings`);
  // The biggest outlines get a second copy further back, so they read as solid when turned.
  const backs = [...pieces].filter((p) => !p.accent && p.length > 0.7).sort((a, b) => b.length - a.length).slice(0, Math.min(8, STRINGS - pieces.length));
  pieces.push(...backs.map((p) => ({ ...p, z: -0.2 })));
  for (let left = STRINGS - pieces.length; left > 0; left--) pieces.reduce((a, b) => (b.length / b.n > a.length / a.n ? b : a)).n++;
  return pieces
    .flatMap((p) => Array.from({ length: p.n }, (_, i) => ({ ...p, pts: sample(p.pts, i / p.n, (i + 1) / p.n) })))
    .map((s) => (s.pts[0][0] > s.pts.at(-1)[0] ? { ...s, pts: s.pts.reverse() } : s))
    .map((s) => ({ ...s, y: s.pts.reduce((sum, p) => sum + p[1], 0) }))
    .sort((a, b) => a.y - b.y);
}

const size = STRINGS * 2 + STRINGS * POINTS * 4;
const buf = Buffer.alloc(size * SHAPES.length);
SHAPES.forEach((name, n) => {
  let at = n * size;
  const list = strings(instrumentArt[name]);
  for (const s of list) { buf.writeInt8(Math.round(s.z * 127), at++); buf.writeUInt8(s.accent ? 1 : 0, at++); }
  for (const s of list) for (const p of s.pts) for (const v of p) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), at); at += 2; }
});
fs.writeFileSync(path.join(root, "public/strings.bin"), buf);
console.log(`public/strings.bin: ${buf.length} bytes`);
