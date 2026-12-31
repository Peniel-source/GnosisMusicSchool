import { POINTS, STRINGS } from "./format";

/** A full-screen wash: the stage, with one soft light that moves between scenes. */
export const BACKDROP_VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const BACKDROP_FRAG = `#version 300 es
precision highp float;
uniform vec2 uView;
uniform vec3 uLight; // x, y, strength
uniform vec3 uStage, uGlow;
out vec4 color;
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uView) / uView.y;
  float d = length((p - uLight.xy) * vec2(0.8, 1.0));
  float light = uLight.z * exp(-d * d * 1.1);
  // Fades out at the top and bottom so the next section joins without a seam.
  light *= smoothstep(0.0, 0.3, 1.0 - abs(p.y));
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  color = vec4(mix(uStage, uGlow, light) + grain / 255.0, 1.0);
}`;

/** Each instance is one short piece of one string, drawn as a soft-edged capsule. */
export const STRINGS_VERT = `#version 300 es
precision highp float;
uniform highp sampler2D uShapes;
uniform ivec2 uRows;     // shape we come from, shape we go to
uniform float uMorph;    // 0..1 between them
uniform vec4 uBoxA, uBoxB;   // scale x, scale y, centre x, centre y
uniform vec4 uFeelA, uFeelB; // wave height, turn (0 or 1), opacity, thickness
uniform vec2 uTurn;      // yaw, pitch
uniform vec3 uPointer;   // x, y, strength
uniform float uTime, uAspect, uPixel, uGlowOn;
uniform vec2 uView;
out vec2 vAt;
flat out float vLength;
flat out float vWidth;
flat out vec4 vColor;

const int POINTS = ${POINTS};
const float LAST = ${(POINTS - 1).toFixed(1)};
const float TOP = ${(STRINGS - 1).toFixed(1)};

vec2 place(vec4 d, vec4 box, vec4 feel, float u, float v) {
  vec3 p = d.xyz;
  float cy = cos(uTurn.x * feel.y), sy = sin(uTurn.x * feel.y);
  p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy);
  float cx = cos(uTurn.y * feel.y), sx = sin(uTurn.y * feel.y);
  p.yz = vec2(p.y * cx - p.z * sx, p.z * cx + p.y * sx);
  p.xy /= 1.0 - p.z * 0.35 * feel.y;
  vec2 q = p.xy * box.xy + box.zw;
  float swell = sin(3.14159 * u);
  float wave = sin(u * 6.0 + v * 2.6 + uTime * 0.55) * 0.55
             + sin(u * 11.0 - v * 4.0 - uTime * 0.8) * 0.28
             + sin(u * 19.0 + v * 7.0 + uTime * 1.3) * 0.10;
  q.y += feel.x * swell * sqrt(swell) * wave;
  return q;
}

vec2 at(int s, int k, out float accent, out float depth) {
  float u = float(k) / LAST, v = float(s) / TOP;
  vec4 a = texelFetch(uShapes, ivec2(k, uRows.x * ${STRINGS} + s), 0);
  vec4 b = texelFetch(uShapes, ivec2(k, uRows.y * ${STRINGS} + s), 0);
  // Strings leave one after another, and shiver on the way.
  float own = fract(float(s) * 0.618034);
  float t = clamp(uMorph * 1.45 - own * 0.45, 0.0, 1.0);
  t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  vec2 q = mix(place(a, uBoxA, uFeelA, u, v), place(b, uBoxB, uFeelB, u, v), t);
  float mid = 4.0 * t * (1.0 - t);
  q += mid * 0.10 * vec2(cos(own * 6.283 + u * 5.0), sin(own * 12.566 + u * 7.0));
  // Strings bow away from the pointer and ring.
  vec2 away = q - uPointer.xy;
  float near = exp(-dot(away, away) * 9.0) * uPointer.z;
  q += normalize(away + 1e-4) * near * (0.13 + 0.02 * sin(uTime * 38.0 + own * 6.283));
  accent = mix(a.w, b.w, t);
  depth = mix(a.z, b.z, t);
  return q;
}

void main() {
  int s = gl_InstanceID / (POINTS - 1), k = gl_InstanceID % (POINTS - 1);
  float accentA, accentB, zA, zB;
  vec2 toPx = vec2(uView.x / uAspect, uView.y) * 0.5;
  vec2 a = at(s, k, accentA, zA) * toPx, b = at(s, k + 1, accentB, zB) * toPx;
  vec2 dir = b - a;
  float len = length(dir);
  dir = len > 0.001 ? dir / len : vec2(1.0, 0.0);
  float own = clamp(uMorph * 1.45 - fract(float(s) * 0.618034) * 0.45, 0.0, 1.0);
  vec4 feel = mix(uFeelA, uFeelB, own);
  float width = feel.w * uPixel;
  float reach = width + mix(1.5, 9.0, uGlowOn) * uPixel;
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vAt = vec2(mix(-reach, len + reach, corner.x), mix(-reach, reach, corner.y));
  vLength = len;
  vWidth = width;
  float v = float(s) / TOP;
  vec3 cool = mix(vec3(0.20, 0.78, 0.74), vec3(0.88, 0.99, 0.97), 0.5 + 0.5 * sin(v * 9.0 + 1.0));
  float back = smoothstep(0.0, -0.15, zA);
  vColor = vec4(mix(cool, vec3(0.973, 0.733, 0.302), accentA), feel.z * mix(1.0, 0.34, back));
  vec2 px = a + dir * vAt.x + vec2(-dir.y, dir.x) * vAt.y;
  gl_Position = vec4(px / (uView * 0.5), 0.0, 1.0);
}`;

export const STRINGS_FRAG = `#version 300 es
precision highp float;
uniform float uPixel, uGlowOn;
in vec2 vAt;
flat in float vLength;
flat in float vWidth;
flat in vec4 vColor;
out vec4 color;
void main() {
  float d = length(vec2(vAt.x - clamp(vAt.x, 0.0, vLength), vAt.y));
  float line = 1.0 - smoothstep(vWidth - 0.6, vWidth + 0.7, d);
  float halo = exp(-d * d / (9.0 * uPixel * uPixel)) * 0.26 * uGlowOn;
  color = vec4(vColor.rgb * vColor.a * max(line, halo), 1.0);
}`;
