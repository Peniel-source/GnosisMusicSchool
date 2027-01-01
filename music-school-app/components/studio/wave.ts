/**
 * The wave that knocks the studio into place. A front as wide as the screen
 * gathers along the top edge, then tears down to the bottom. WebGL paints its
 * light; where the browser can (Chromium), a strip of glass travels with it and
 * really bends the page behind it, each colour by a different amount.
 */

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, front, charge, fade;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float smoke(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
  return v;
}
// How far the front has run ahead or lagged at x. Each colour bends a little differently.
float edge(float x, float lag) {
  return (noise(vec2(x * 1.7 + 4.0, time * 0.9 + lag)) - 0.5) * 0.17 + (noise(vec2(x * 5.5, time * 2.1 - lag)) - 0.5) * 0.05;
}
float line(float d, float w) { return w / (abs(d) + w) * smoothstep(0.07, 0.0, abs(d)); }

void main() {
  vec2 uv = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y; // y runs down, 1.0 is the screen's height
  float behind = front + edge(uv.x, 0.0) - uv.y;
  float pool = charge * smoothstep(0.26, 0.0, uv.y);
  if ((behind < -0.12 || behind > 0.62) && pool <= 0.0) { gl_FragColor = vec4(0.0); return; }

  vec2 q = vec2(uv.x * 1.5, uv.y * 2.6 - front * 1.4);
  vec2 bend = vec2(smoke(q + time * 0.25), smoke(q + 7.7 - time * 0.2));
  float s = smoke(q * 1.3 + bend * 2.4);

  vec3 ink = vec3(0.10, 0.03, 0.30), violet = vec3(0.34, 0.13, 0.80), plum = vec3(0.60, 0.11, 0.48);
  vec3 petrol = vec3(0.02, 0.36, 0.44), brass = vec3(0.97, 0.73, 0.30);
  vec3 body = mix(ink, violet, smoothstep(0.28, 0.62, s));
  body = mix(body, petrol, smoothstep(0.42, 0.72, bend.x));
  body = mix(body, plum, smoothstep(0.50, 0.74, bend.y) * 0.85);

  // Dense just behind the edge, torn into wisps further back.
  float tail = smoothstep(0.0, 0.03, behind) * exp(-max(behind, 0.0) * 4.2) * smoothstep(0.62, 0.3, behind);
  float wisps = smoothstep(0.12, 0.62, s + 0.55 * exp(-max(behind, 0.0) * 6.0));
  float veil = tail * wisps;

  // Three edges that never quite line up, like light through thick glass.
  float a = line(behind, 0.0035);
  float b = line(front + edge(uv.x, 0.22) - 0.018 - uv.y, 0.003);
  float c = line(front + edge(uv.x, 0.45) - 0.040 - uv.y, 0.0025);
  // Ripples caught in the wake.
  float rings = pow(0.5 + 0.5 * sin(behind * 95.0 + s * 9.0), 9.0) * exp(-max(behind, 0.0) * 9.0) * step(0.0, behind);
  vec3 light = a * mix(vec3(0.80, 0.74, 1.0), brass, smoothstep(0.55, 0.85, noise(vec2(uv.x * 2.3, time)))) + b * vec3(0.68, 0.16, 0.66) + c * vec3(0.04, 0.46, 0.55);
  light += rings * mix(violet, petrol, bend.x) * 0.7;

  // The power pooling along the top edge before it goes.
  float gather = pool * pool * smoothstep(0.25, 0.7, s + charge * 0.2);
  light += pool * line(uv.y - 0.012 - 0.03 * charge * s, 0.006) * vec3(0.72, 0.56, 1.0);

  float cover = clamp(veil + gather, 0.0, 0.96);
  vec3 colour = body * (1.25 + s * 0.6) * cover + light;
  float alpha = clamp(cover + max(light.r, max(light.g, light.b)) * 0.8, 0.0, 1.0);
  gl_FragColor = vec4(min(colour, vec3(1.0)), alpha) * fade;
}`;

/** From above the screen to below it, in screen heights. */
const START = -0.14, END = 1.66;
const GATHER = 760;
export const TRAVEL = 1900;

/** Where the front is, `t` ms after it is let go: it leaves hard and eases a little. */
const frontAt = (t: number) => START + (END - START) * (1 - Math.pow(1 - Math.min(t / TRAVEL, 1), 1.35));
/** When the front reaches a height on screen, in ms after it is let go. */
export const reaches = (y: number) => {
  const p = Math.min(Math.max((y / window.innerHeight - START) / (END - START), 0), 1);
  return TRAVEL * (1 - Math.pow(1 - p, 1 / 1.35));
};

function paint(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { size: at("size"), time: at("time"), front: at("front"), charge: at("charge"), fade: at("fade") };
  return {
    draw(time: number, front: number, charge: number, fade: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.size, canvas.width, canvas.height);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.front, front);
      gl.uniform1f(u.charge, charge);
      gl.uniform1f(u.fade, fade);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    free: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** A picture of how far to push each point: red sideways, green up and down, grey for not at all. */
function bendMap() {
  const w = 192, h = 96;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  const image = c.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const hold = Math.sin(Math.PI * v) ** 2 * Math.min(1, u * 16, (1 - u) * 16);
      const side = Math.sin(v * 15 + Math.sin(u * 11) * 1.7) * 0.6 + Math.sin(u * 27 + v * 8) * 0.4;
      const fall = Math.sin(v * 9.5 + Math.sin(u * 17 + 1) * 0.9);
      const i = (y * w + x) * 4;
      image.data[i] = 128 + side * hold * 110;
      image.data[i + 1] = 128 + fall * hold * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  c.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Glass as an SVG filter: red and blue are bent a little further than green, so edges split into violet. */
function glass(width: number, height: number) {
  const holder = document.createElement("div");
  const pass = (name: string, scale: number, row: string) =>
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="${name}0"/><feColorMatrix in="${name}0" values="${row}" result="${name}"/>`;
  holder.innerHTML = `<svg width="0" height="0" style="position:absolute"><filter id="studio-glass" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feImage href="${bendMap()}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none" result="map"/>
    ${pass("rb", 135, "1 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0")}
    ${pass("g", 128, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0")}
    <feBlend in="rb" in2="g" mode="screen"/>
  </filter></svg>`;
  return holder;
}

/** Gets everything ready early, so letting the wave go costs nothing. */
export function createWave() {
  const width = document.documentElement.clientWidth, height = window.innerHeight;
  const root = document.createElement("div");
  root.className = "studio-blast";
  root.setAttribute("aria-hidden", "true");

  const band = Math.round(Math.min(Math.max(height * 0.38, 220), 420));
  const strip = document.createElement("div");
  strip.className = "studio-bend";
  strip.style.height = `${band}px`;
  // Only Chromium bends the page through a filter. Others show the light and the moving cards.
  if ("userAgentData" in navigator) {
    root.append(glass(width, band));
    strip.style.backdropFilter = "url(#studio-glass)";
  }

  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1500 / width, 1100 / height);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const light = paint(canvas);
  if (!light) strip.classList.add("studio-bend-plain");
  root.append(strip, canvas);

  let frame = 0;
  let gone = false;
  function stop() {
    gone = true;
    cancelAnimationFrame(frame);
    light?.free();
    root.remove();
  }

  /** Gathers at the top edge, then lets go. Calls back at that moment. */
  function play(release: () => void) {
    if (gone) return;
    document.body.append(root);
    strip.style.visibility = "hidden";
    let began = 0, freed = false;
    const tick = (now: number) => {
      if (gone) return;
      began ||= now;
      const t = now - began - GATHER;
      if (t >= 0 && !freed) {
        freed = true;
        strip.style.visibility = "";
        release();
      }
      const front = t < 0 ? START : frontAt(t);
      const charge = t < 0 ? (1 + t / GATHER) ** 2 : Math.max(0, 1 - t / 260);
      strip.style.transform = `translate3d(0, ${front * height - band * 0.62}px, 0)`;
      light?.draw((now - began) / 1000 + 3, front, charge, 1);
      if (t < TRAVEL) frame = requestAnimationFrame(tick);
      else stop();
    };
    frame = requestAnimationFrame(tick);
  }

  return { play, stop };
}
