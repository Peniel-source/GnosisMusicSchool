import { POINTS, SHAPES, STRINGS } from "./format";
import { BACKDROP_FRAG, BACKDROP_VERT, STRINGS_FRAG, STRINGS_VERT } from "./shaders";

/**
 * Draws the strings. All shapes sit in one texture and the graphics card does
 * the bending, so a frame costs the main thread a handful of numbers.
 */

/** Rows of the shape texture. Instruments follow in SHAPES order. */
export const FIELD = 0;
export const ONE_STRING = 1;
export const STAVE = 2;
export const INSTRUMENTS = 3;
const ROWS = INSTRUMENTS + SHAPES.length;

export interface Look {
  row: number;
  /** scale x, scale y, centre x, centre y. y runs -1..1; x runs -aspect..aspect. */
  box: [number, number, number, number];
  /** wave height, turns with the pointer (0/1), opacity, line thickness */
  feel: [number, number, number, number];
  /** light position and strength */
  light: [number, number, number];
}

export interface Frame {
  from: Look;
  to: Look;
  morph: number;
  time: number;
  turn: [number, number];
  pointer: [number, number, number];
}

const STAGE = [0.0314, 0.1451, 0.1608]; // --stage, #082529
const GLOW = [0.0549, 0.3294, 0.3373];

function program(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
    throw new Error(`Strings could not start: ${gl.getProgramInfoLog(p)} ${log}`);
  }
  const at = (name: string) => gl.getUniformLocation(p, name);
  return { p, at };
}

/** The shapes that are simple enough to work out here. */
function plainShapes(data: Float32Array) {
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  for (let s = 0; s < STRINGS; s++) {
    const v = s / (STRINGS - 1);
    // The stave: five bundles of strings, each bundle drawn tight.
    const bundle = Math.min(4, Math.floor(v * 5));
    const ys = { [FIELD]: mix(-1, 1, v), [ONE_STRING]: (v - 0.5) * 0.004, [STAVE]: (bundle - 2) * 0.5 };
    for (const [row, y] of Object.entries(ys)) {
      for (let k = 0; k < POINTS; k++) {
        const i = ((Number(row) * STRINGS + s) * POINTS + k) * 4;
        data[i] = mix(-1, 1, k / (POINTS - 1));
        data[i + 1] = y;
      }
    }
  }
}

function instrumentShapes(data: Float32Array, file: ArrayBuffer) {
  const view = new DataView(file);
  let at = 0;
  for (let n = 0; n < SHAPES.length; n++) {
    const meta = at;
    at += STRINGS * 2;
    for (let s = 0; s < STRINGS; s++) {
      const z = view.getInt8(meta + s * 2) / 127;
      const accent = view.getUint8(meta + s * 2 + 1);
      for (let k = 0; k < POINTS; k++, at += 4) {
        const i = (((INSTRUMENTS + n) * STRINGS + s) * POINTS + k) * 4;
        data[i] = view.getInt16(at, true) / 32767;
        data[i + 1] = view.getInt16(at + 2, true) / 32767;
        data[i + 2] = z;
        data[i + 3] = accent;
      }
    }
  }
}

export function createStrings(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const backdrop = program(gl, BACKDROP_VERT, BACKDROP_FRAG);
  const strings = program(gl, STRINGS_VERT, STRINGS_FRAG);
  const b = { view: backdrop.at("uView"), light: backdrop.at("uLight"), stage: backdrop.at("uStage"), glow: backdrop.at("uGlow") };
  const u = Object.fromEntries(
    ["uShapes", "uRows", "uMorph", "uBoxA", "uBoxB", "uFeelA", "uFeelB", "uTurn", "uPointer", "uTime", "uAspect", "uPixel", "uGlowOn", "uView"].map((n) => [n, strings.at(n)])
  );

  const data = new Float32Array(POINTS * STRINGS * ROWS * 4);
  plainShapes(data);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const upload = () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, POINTS, STRINGS * ROWS, 0, gl.RGBA, gl.FLOAT, data);
  upload();
  gl.bindVertexArray(gl.createVertexArray());

  let glowOn = 1;
  let pixel = 1;

  return {
    loadInstruments(file: ArrayBuffer) {
      instrumentShapes(data, file);
      upload();
    },
    /** @param quality device pixels per CSS pixel to draw at */
    resize(width: number, height: number, quality: number, glow: boolean) {
      canvas.width = Math.round(width * quality);
      canvas.height = Math.round(height * quality);
      pixel = quality;
      glowOn = glow ? 1 : 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw({ from, to, morph, time, turn, pointer }: Frame) {
      const { width, height } = canvas;
      const light = from.light.map((v, i) => v + (to.light[i] - v) * morph);
      gl.disable(gl.BLEND);
      gl.useProgram(backdrop.p);
      gl.uniform2f(b.view, width, height);
      gl.uniform3f(b.light, light[0], light[1], light[2]);
      gl.uniform3fv(b.stage, STAGE);
      gl.uniform3fv(b.glow, GLOW);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // MAX keeps the brighter colour, so overlapping pieces never leave dots.
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.useProgram(strings.p);
      gl.uniform1i(u.uShapes, 0);
      gl.uniform2i(u.uRows, from.row, to.row);
      gl.uniform1f(u.uMorph, morph);
      gl.uniform4fv(u.uBoxA, from.box);
      gl.uniform4fv(u.uBoxB, to.box);
      gl.uniform4fv(u.uFeelA, from.feel);
      gl.uniform4fv(u.uFeelB, to.feel);
      gl.uniform2fv(u.uTurn, turn);
      gl.uniform3fv(u.uPointer, pointer);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uAspect, width / height);
      gl.uniform1f(u.uPixel, pixel);
      gl.uniform1f(u.uGlowOn, glowOn);
      gl.uniform2f(u.uView, width, height);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, STRINGS * (POINTS - 1));
    },
    destroy() {
      gl.deleteTexture(texture);
      gl.deleteProgram(backdrop.p);
      gl.deleteProgram(strings.p);
    },
  };
}

export type Strings = NonNullable<ReturnType<typeof createStrings>>;
