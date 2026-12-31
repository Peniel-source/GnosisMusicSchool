import { audio } from "@/lib/sound";

/** Every sound in the studio room, made in the browser. No recordings to download. */

export const INSTRUMENTS = [
  { id: "piano", name: "Grand piano", slug: "piano" },
  { id: "drums", name: "Drum kit", slug: "drums" },
  { id: "electric", name: "Lead guitar", slug: "lead-guitar" },
  { id: "bass", name: "Bass guitar", slug: "bass-guitar" },
  { id: "acoustic", name: "Acoustic guitar", slug: "guitar-acoustic" },
  { id: "sax", name: "Saxophone", slug: "saxophone" },
  { id: "trumpet", name: "Trumpet", slug: "trumpet-brass" },
  { id: "mic", name: "Microphone", slug: "vocals" },
] as const;
export type InstrumentId = (typeof INSTRUMENTS)[number]["id"];

/** One sound: when (in beats), which note, for how long. For drums the note is a DRUM. */
export type Hit = { at: number; note: number; len: number; vel?: number };

export const DRUM = { kick: 0, snare: 1, hat: 2, tomHigh: 3, tomMid: 4, tomLow: 5, crash: 6, ride: 7 } as const;
export const BEAT = 0.6;

/** All in C and at one speed, so pressing several builds a band. */
const seq = (list: [number, number, number, number?][]): Hit[] => list.map(([at, note, len, vel]) => ({ at, note, len, vel }));
export const PHRASES: Record<InstrumentId, Hit[]> = {
  piano: seq([
    [0, 48, 2], [0, 64, 1], [0.5, 67, 1], [1, 72, 1], [1.5, 76, 1], [2, 53, 2], [2, 69, 1], [2.5, 72, 1], [3, 77, 1], [3.5, 74, 0.5],
    [4, 48, 3, 1.1], [4, 55, 3], [4, 64, 3], [4, 72, 3], [4.02, 76, 3, 1.1], [4.5, 79, 2, 0.6], [5, 84, 2, 0.5],
  ]),
  drums: seq([
    [0, 0, 1], [0, 2, 1], [0.5, 2, 1, 0.6], [1, 1, 1], [1, 2, 1], [1.5, 2, 1, 0.6], [1.75, 0, 1, 0.7], [2, 0, 1], [2, 2, 1], [2.5, 2, 1, 0.6],
    [3, 3, 1], [3.25, 3, 1, 0.8], [3.5, 4, 1], [3.75, 4, 1, 0.8], [4, 5, 1], [4.25, 5, 1, 0.9], [4.5, 1, 1, 0.8], [5, 0, 1, 1.2], [5, 6, 1, 1.1],
  ]),
  electric: seq([
    [0, 67, 0.5], [0.5, 69, 0.25], [0.75, 72, 0.75], [1.5, 74, 0.5], [2, 76, 1, 1.1], [3, 74, 0.25], [3.25, 72, 0.25], [3.5, 69, 0.5], [4, 72, 2, 1.1], [4, 67, 2, 0.8],
  ]),
  bass: seq([[0, 36, 0.7], [0.75, 36, 0.2, 0.7], [1, 43, 0.5], [1.5, 45, 0.5], [2, 41, 0.7], [2.75, 41, 0.2, 0.7], [3, 43, 0.4], [3.5, 47, 0.4], [4, 36, 2, 1.1]]),
  acoustic: seq([
    [0, 48, 3], [0.5, 60, 2], [1, 64, 2], [1.5, 67, 2], [2, 53, 3], [2.5, 60, 2], [3, 65, 2], [3.5, 69, 2],
    [4, 48, 4], [4.04, 52, 4], [4.08, 55, 4], [4.12, 60, 4], [4.16, 64, 4], [4.2, 72, 4],
  ]),
  sax: seq([[0, 64, 0.45], [0.5, 67, 0.45], [1, 69, 0.9], [2, 72, 0.7], [2.75, 71, 0.2], [3, 69, 0.45], [3.5, 67, 0.45], [4, 72, 1.8, 1.1]]),
  trumpet: seq([[0, 67, 0.3], [0.5, 67, 0.2], [0.75, 67, 0.2], [1, 72, 0.9], [2, 71, 0.3], [2.5, 72, 0.3], [3, 74, 0.8], [4, 76, 1.8, 1.1]]),
  mic: seq([[0, 60, 1.9], [0, 64, 1.9], [0, 67, 1.9], [2, 60, 1.9], [2, 65, 1.9], [2, 69, 1.9], [4, 60, 2.4], [4, 64, 2.4], [4, 67, 2.4], [4, 72, 2.4]]),
};

type Desk = { ctx: AudioContext; dry: GainNode; wet: GainNode; master: GainNode; noise: AudioBuffer };
let desk: Desk | null = null;
let muted = false;

function room(ctx: AudioContext) {
  const length = ctx.sampleRate * 1.7;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < length; i++) {
      low += ((Math.random() * 2 - 1) - low) * 0.45;
      data[i] = low * (1 - i / length) ** 3.2;
    }
  }
  return buffer;
}

function getDesk(): Desk {
  if (desk) return desk;
  const ctx = audio();
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.85;
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -14;
  limit.ratio.value = 5;
  master.connect(limit).connect(ctx.destination);
  const dry = ctx.createGain();
  dry.connect(master);
  const wet = ctx.createGain();
  const reverb = ctx.createConvolver();
  reverb.buffer = room(ctx);
  wet.connect(reverb).connect(master);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  noise.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
  return (desk = { ctx, dry, wet, master, noise });
}

export function setMuted(on: boolean) {
  muted = on;
  if (desk) desk.master.gain.setTargetAtTime(on ? 0 : 0.85, desk.ctx.currentTime, 0.04);
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function send({ ctx, dry, wet }: Desk, amount: number, pan = 0) {
  const input = ctx.createGain();
  const place = ctx.createStereoPanner();
  place.pan.value = pan;
  const reverb = ctx.createGain();
  reverb.gain.value = amount;
  input.connect(place);
  place.connect(dry);
  place.connect(reverb).connect(wet);
  return input;
}

function filter(ctx: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7, gain = 0) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = q;
  f.gain.value = gain;
  return f;
}

/** A plucked string (Karplus-Strong), kept so each note is only worked out once. */
const plucks = new Map<string, AudioBuffer>();
function pluck(ctx: AudioContext, midi: number, soft: number, seconds: number) {
  const key = `${midi}/${soft}`;
  const known = plucks.get(key);
  if (known) return known;
  const rate = ctx.sampleRate;
  const period = rate / hz(midi) - 0.5;
  const size = Math.floor(period);
  const part = period - size;
  const ring = new Float32Array(size + 1);
  let low = 0, sum = 0;
  for (let i = 0; i <= size; i++) sum += ring[i] = low += ((Math.random() * 2 - 1) - low) * soft;
  for (let i = 0; i <= size; i++) ring[i] -= sum / (size + 1);
  const buffer = ctx.createBuffer(1, rate * seconds, rate);
  const out = buffer.getChannelData(0);
  const loss = 0.9995 ** Math.max(1, 220 / hz(midi)) * 0.9988;
  let last = 0, peak = 0, j = 0;
  for (let i = 0; i < out.length; i++) {
    const a = ring[j], b = ring[(j + 1) % (size + 1)];
    // The fraction keeps high notes in tune.
    const now = a * (1 - part) + b * part;
    ring[j] = (now * 0.5 + last * 0.5) * loss;
    last = now;
    out[i] = now;
    peak = Math.max(peak, Math.abs(now));
    j = (j + 1) % (size + 1);
  }
  for (let i = 0; i < out.length; i++) out[i] /= peak || 1;
  plucks.set(key, buffer);
  return buffer;
}

function burst(d: Desk, at: number, seconds: number, level: number, to: AudioNode, ...chain: AudioNode[]) {
  const source = d.ctx.createBufferSource();
  source.buffer = d.noise;
  const gain = d.ctx.createGain();
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  let node: AudioNode = source;
  for (const next of [...chain, gain, to]) node = node.connect(next);
  source.start(at, Math.random());
  source.stop(at + seconds);
}

function thump(d: Desk, at: number, from: number, to: number, seconds: number, level: number, out: AudioNode) {
  const osc = d.ctx.createOscillator();
  const gain = d.ctx.createGain();
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.35);
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + seconds);
}

function drum(d: Desk, piece: number, at: number, v: number) {
  const out = send(d, piece === DRUM.kick ? 0.06 : 0.22);
  const hp = (f: number) => filter(d.ctx, "highpass", f);
  if (piece === DRUM.kick) {
    thump(d, at, 150, 46, 0.42, 1.1 * v, out);
    burst(d, at, 0.02, 0.35 * v, out, filter(d.ctx, "lowpass", 3500));
  } else if (piece === DRUM.snare) {
    thump(d, at, 240, 170, 0.16, 0.45 * v, out);
    burst(d, at, 0.2, 0.55 * v, out, hp(1500), filter(d.ctx, "peaking", 4200, 0.8, 6));
  } else if (piece === DRUM.hat) burst(d, at, 0.07, 0.24 * v, out, hp(7500));
  else if (piece === DRUM.crash) {
    burst(d, at, 1.9, 0.34 * v, out, hp(4200), filter(d.ctx, "peaking", 6500, 1, 7));
    burst(d, at, 0.5, 0.14 * v, out, filter(d.ctx, "bandpass", 2600, 1.4));
  } else if (piece === DRUM.ride) {
    burst(d, at, 0.9, 0.16 * v, out, hp(6200));
    thump(d, at, 3150, 3140, 0.6, 0.05 * v, out);
  } else {
    const [from, to] = { [DRUM.tomHigh]: [240, 150], [DRUM.tomMid]: [190, 115], [DRUM.tomLow]: [140, 80] }[piece] ?? [180, 110];
    thump(d, at, from, to, 0.45, 0.8 * v, out);
    burst(d, at, 0.04, 0.16 * v, out, filter(d.ctx, "lowpass", 2600));
  }
}

let drive: Float32Array<ArrayBuffer> | null = null;

function guitar(d: Desk, id: "acoustic" | "electric" | "bass", midi: number, at: number, len: number, v: number) {
  const { ctx } = d;
  const source = ctx.createBufferSource();
  source.buffer = pluck(ctx, midi, id === "bass" ? 0.16 : id === "electric" ? 0.7 : 0.5, id === "bass" ? 3 : 3.5);
  const gain = ctx.createGain();
  const hold = Math.max(0.15, len);
  const level = { acoustic: 0.42, electric: 0.5, bass: 0.75 }[id] * v;
  gain.gain.setValueAtTime(level, at);
  gain.gain.setValueAtTime(level, at + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + hold + 0.35);
  let node: AudioNode = source;
  if (id === "electric") {
    drive ??= Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 512 - 1) * 5) * 0.55);
    const amp = ctx.createWaveShaper();
    amp.curve = drive;
    amp.oversample = "2x";
    // A little vibrato on held notes.
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 5.4;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(len > 0.5 ? 14 : 0, at + 0.7);
    lfo.connect(depth).connect(source.detune);
    lfo.start(at);
    lfo.stop(at + hold + 0.4);
    for (const n of [amp, filter(ctx, "highpass", 120), filter(ctx, "peaking", 1500, 0.8, 4), filter(ctx, "lowpass", 3600)]) node = node.connect(n);
  } else if (id === "acoustic") {
    for (const n of [filter(ctx, "peaking", 190, 1.1, 5), filter(ctx, "peaking", 2600, 0.7, 3), filter(ctx, "highpass", 70)]) node = node.connect(n);
  } else {
    for (const n of [filter(ctx, "lowpass", 1100), filter(ctx, "peaking", 90, 0.8, 5)]) node = node.connect(n);
  }
  node.connect(gain).connect(send(d, { acoustic: 0.3, electric: 0.34, bass: 0.07 }[id], { acoustic: 0.35, electric: 0.18, bass: 0.3 }[id]));
  source.start(at);
  source.stop(at + hold + 0.4);
}

function piano(d: Desk, midi: number, at: number, len: number, v: number) {
  const { ctx } = d;
  const out = ctx.createGain();
  const f = hz(midi);
  const ring = Math.max(0.5, 3.6 - (midi - 36) * 0.045);
  out.gain.setValueAtTime(1, at);
  out.gain.setValueAtTime(1, at + len);
  out.gain.exponentialRampToValueAtTime(0.0001, at + len + 0.5);
  out.connect(send(d, 0.26, Math.max(-0.5, Math.min(0.5, (midi - 62) / 60)) - 0.15));
  const end = at + Math.min(ring, len + 0.55);
  for (let n = 1; n <= 7; n++) {
    // Real strings are stiff, so the overtones sit slightly sharp.
    const partial = f * n * Math.sqrt(1 + 0.0004 * n * n);
    if (partial > 9000) break;
    for (const spread of n < 3 ? [-0.8, 0.8] : [0]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = partial;
      osc.detune.value = spread;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime((0.2 * v * 0.62 ** (n - 1)) / (n < 3 ? 2 : 1), at + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + ring / n ** 0.75);
      osc.connect(gain).connect(out);
      osc.start(at);
      osc.stop(end);
    }
  }
  burst(d, at, 0.035, 0.05 * v, out, filter(ctx, "bandpass", 1100, 0.7));
}

function horn(d: Desk, id: "sax" | "trumpet", midi: number, at: number, len: number, v: number) {
  const { ctx } = d;
  const sax = id === "sax";
  const gain = ctx.createGain();
  const level = (sax ? 0.27 : 0.33) * v;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + (sax ? 0.05 : 0.025));
  gain.gain.linearRampToValueAtTime(level * 0.8, at + 0.14);
  gain.gain.setValueAtTime(level * 0.8, at + len);
  gain.gain.linearRampToValueAtTime(0, at + len + 0.09);
  // Brass gets brighter as it gets louder: the filter opens with each note.
  const tone = filter(ctx, "lowpass", 500, sax ? 1 : 0.8);
  tone.frequency.setValueAtTime(500, at);
  tone.frequency.linearRampToValueAtTime(sax ? 2300 : 4600, at + (sax ? 0.09 : 0.05));
  tone.frequency.linearRampToValueAtTime(sax ? 1700 : 3000, at + len);
  const body = filter(ctx, "peaking", sax ? 720 : 1250, 1.3, sax ? 9 : 6);
  const nose = filter(ctx, "peaking", sax ? 1500 : 2600, 2, sax ? 5 : 4);
  tone.connect(body).connect(nose).connect(gain).connect(send(d, 0.34, sax ? -0.2 : 0.2));
  const lfo = ctx.createOscillator(), depth = ctx.createGain();
  lfo.frequency.value = 5.2;
  depth.gain.setValueAtTime(0, at);
  depth.gain.linearRampToValueAtTime(len > 0.4 ? 16 : 0, at + 0.55);
  lfo.connect(depth);
  lfo.start(at);
  lfo.stop(at + len + 0.1);
  for (const [type, detune, amount] of [["sawtooth", -4, 0.6], [sax ? "square" : "sawtooth", 4, 0.4]] as const) {
    const osc = ctx.createOscillator(), mix = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz(midi) * 0.965, at);
    osc.frequency.exponentialRampToValueAtTime(hz(midi), at + 0.05);
    osc.detune.value = detune;
    mix.gain.value = amount;
    depth.connect(osc.detune);
    osc.connect(mix).connect(tone);
    osc.start(at);
    osc.stop(at + len + 0.1);
  }
  burst(d, at, 0.09, sax ? 0.05 : 0.025, gain, filter(ctx, "bandpass", 3000, 0.6));
}

/** A sung "ah": a buzzing source through the three resonances of an open mouth. */
function voice(d: Desk, midi: number, at: number, len: number, v: number) {
  const { ctx } = d;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.3 * v, at + 0.18);
  gain.gain.setValueAtTime(0.3 * v, at + len * 0.8);
  gain.gain.linearRampToValueAtTime(0, at + len + 0.35);
  gain.connect(send(d, 0.6, ((midi % 5) - 2) / 5));
  const mouth = [[760, 7, 1], [1180, 9, 0.5], [2700, 9, 0.2]].map(([f, q, level]) => {
    const band = filter(ctx, "bandpass", f, q), mix = ctx.createGain();
    mix.gain.value = level;
    band.connect(mix).connect(gain);
    return band;
  });
  for (const detune of [-9, 0, 8]) {
    const osc = ctx.createOscillator(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = hz(midi);
    osc.detune.value = detune;
    lfo.frequency.value = 4.8 + detune * 0.03;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(18, at + 0.8);
    lfo.connect(depth).connect(osc.detune);
    mouth.forEach((band) => osc.connect(band));
    for (const o of [osc, lfo]) {
      o.start(at);
      o.stop(at + len + 0.4);
    }
  }
}

/** Sounds one note now, or `wait` seconds from now. `len` is in seconds. */
export function sound(id: InstrumentId, note: number, wait = 0, len = 0.8, vel = 1) {
  if (muted) return;
  const d = getDesk();
  const at = d.ctx.currentTime + 0.01 + wait;
  if (id === "drums") drum(d, note, at, vel * 0.82);
  else if (id === "piano") piano(d, note, at, len, vel);
  else if (id === "sax" || id === "trumpet") horn(d, id, note, at, len, vel);
  else if (id === "mic") voice(d, note, at, len, vel * 1.2);
  else guitar(d, id, note, at, len, vel);
}
