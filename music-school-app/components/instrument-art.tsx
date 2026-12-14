import type { ReactNode } from "react";

/**
 * Line drawings of each instrument, split into parts so they can be
 * assembled piece by piece. All drawn in a 300 x 300 viewBox with
 * stroke="currentColor"; accent parts use the brand colour.
 */

export type ArtPart = {
  key: string;
  /** where the part starts before flying into place (SVG units / degrees) */
  from: { x: number; y: number; r: number };
  el: ReactNode;
};

const accent = "var(--primary)";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* ── Piano (grand, three-quarter front) ── */
const piano: ArtPart[] = [
  {
    key: "case",
    from: { x: -160, y: 40, r: -20 },
    el: <path d="M40 150 L40 118 C40 78 92 58 150 60 C 214 62 262 88 262 128 L262 150 Z" />,
  },
  {
    key: "lid",
    from: { x: 120, y: -140, r: 35 },
    el: (
      <>
        <path d="M44 116 L 196 30 C 232 34 256 58 258 92" />
        <line x1="196" y1="30" x2="206" y2="96" stroke={accent} />
      </>
    ),
  },
  {
    key: "keybed",
    from: { x: 0, y: 140, r: 0 },
    el: <rect x="36" y="150" width="230" height="30" rx="3" />,
  },
  {
    key: "white-keys",
    from: { x: -200, y: 0, r: 0 },
    el: (
      <>
        {range(22).map((i) => (
          <line key={i} x1={46 + i * 10} y1="152" x2={46 + i * 10} y2="178" strokeWidth="1" />
        ))}
      </>
    ),
  },
  {
    key: "black-keys",
    from: { x: 200, y: 0, r: 0 },
    el: (
      <>
        {range(22)
          .filter((i) => ![2, 6, 9, 13, 16, 20].includes(i))
          .map((i) => (
            <rect key={i} x={44 + i * 10} y="152" width="5" height="15" rx="1" fill="currentColor" stroke="none" />
          ))}
      </>
    ),
  },
  {
    key: "legs",
    from: { x: 0, y: 160, r: 0 },
    el: (
      <>
        <path d="M54 180 L58 252 M248 180 L244 252 M150 180 L150 236" />
        <path d="M50 252 h16 M236 252 h16" />
      </>
    ),
  },
  {
    key: "pedals",
    from: { x: 0, y: 120, r: 90 },
    el: <path d="M138 236 h24 M142 244 h4 M150 244 h4 M158 244 h4" stroke={accent} />,
  },
];

/* ── Electric guitar (reuses a 400 x 1000 drawing, scaled) ── */
const G = (children: ReactNode, scale = 0.29, dx = 92, dy = 6) => (
  <g transform={`translate(${dx} ${dy}) scale(${scale})`}>{children}</g>
);
const guitarBody =
  "M200 560 C 250 560 262 520 292 514 C 334 507 350 560 334 612 C 322 650 302 668 320 704 C 348 756 372 806 362 864 C 350 934 282 964 200 964 C 118 964 50 934 38 864 C 28 806 52 756 80 704 C 98 668 78 650 66 612 C 50 560 66 507 108 514 C 138 520 150 560 200 560 Z";

const guitar: ArtPart[] = [
  { key: "body", from: { x: -180, y: 60, r: -40 }, el: G(<path d={guitarBody} />) },
  {
    key: "guard",
    from: { x: 180, y: 80, r: 30 },
    el: G(
      <path
        d="M150 600 C 186 588 232 590 262 604 C 276 640 272 690 290 740 C 306 790 294 850 252 880 C 222 900 168 900 140 884 C 112 866 108 826 120 790 C 134 748 122 690 128 650 C 132 624 138 608 150 600 Z"
        stroke={accent}
      />
    ),
  },
  {
    key: "neck",
    from: { x: 0, y: -220, r: 0 },
    el: G(
      <>
        <rect x="181" y="176" width="38" height="430" rx="4" />
        {range(14).map((i) => (
          <line key={i} x1="182" x2="218" y1={200 + i * 27 - i * i * 0.6} y2={200 + i * 27 - i * i * 0.6} strokeWidth="0.8" />
        ))}
      </>
    ),
  },
  {
    key: "head",
    from: { x: 140, y: -120, r: 60 },
    el: G(
      <>
        <path d="M183 180 L 170 70 C 168 44 184 28 200 28 C 216 28 232 44 230 70 L 217 180 Z" />
        {[62, 100, 138].map((y) => (
          <g key={y}>
            <circle cx="152" cy={y} r="9" />
            <circle cx="248" cy={y} r="9" />
          </g>
        ))}
      </>
    ),
  },
  {
    key: "pickups",
    from: { x: -160, y: -40, r: -90 },
    el: G(
      <>
        <rect x="166" y="672" width="68" height="20" rx="6" />
        <rect x="166" y="748" width="68" height="20" rx="6" />
      </>
    ),
  },
  {
    key: "bridge",
    from: { x: 160, y: 60, r: 45 },
    el: G(
      <>
        <rect x="164" y="830" width="72" height="24" rx="3" />
        {[
          [270, 804],
          [282, 840],
          [262, 868],
        ].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r="11" />
        ))}
      </>
    ),
  },
  {
    key: "strings",
    from: { x: 0, y: -60, r: 0 },
    el: G(
      <>
        {range(6).map((i) => (
          <line key={i} x1={187.5 + i * 5} y1="176" x2={177 + i * 9.2} y2="838" stroke={accent} strokeWidth="0.7" />
        ))}
      </>
    ),
  },
];

/* ── Bass guitar: longer neck, four strings, one big pickup ── */
const bass: ArtPart[] = [
  { key: "body", from: { x: 180, y: 60, r: 40 }, el: G(<path d={guitarBody} />, 0.27, 96, 30) },
  {
    key: "neck",
    from: { x: 0, y: -240, r: 0 },
    el: G(
      <>
        <rect x="182" y="40" width="36" height="570" rx="4" />
        {range(16).map((i) => (
          <line key={i} x1="183" x2="217" y1={70 + i * 32 - i * i * 0.7} y2={70 + i * 32 - i * i * 0.7} strokeWidth="0.8" />
        ))}
      </>,
      0.27,
      96,
      30
    ),
  },
  {
    key: "head",
    from: { x: -160, y: -100, r: -60 },
    el: G(
      <>
        <path d="M184 44 L 176 -60 C 176 -84 196 -96 214 -92 C 230 -88 232 -70 226 -56 L 216 44 Z" />
        {[-60, -30, 0, 30].map((y) => (
          <circle key={y} cx="248" cy={y} r="10" />
        ))}
      </>,
      0.27,
      96,
      30
    ),
  },
  {
    key: "pickup",
    from: { x: -170, y: 40, r: 90 },
    el: G(<rect x="160" y="700" width="80" height="30" rx="8" stroke={accent} />, 0.27, 96, 30),
  },
  {
    key: "bridge",
    from: { x: 170, y: 90, r: -45 },
    el: G(
      <>
        <rect x="160" y="830" width="80" height="28" rx="3" />
        <circle cx="280" cy="820" r="12" />
        <circle cx="270" cy="860" r="12" />
      </>,
      0.27,
      96,
      30
    ),
  },
  {
    key: "strings",
    from: { x: 0, y: -60, r: 0 },
    el: G(
      <>
        {range(4).map((i) => (
          <line key={i} x1={189 + i * 7.5} y1="40" x2={178 + i * 14.5} y2="840" stroke={accent} strokeWidth="1" />
        ))}
      </>,
      0.27,
      96,
      30
    ),
  },
];

/* ── Drum kit ── */
const drums: ArtPart[] = [
  {
    key: "kick",
    from: { x: 0, y: 160, r: 0 },
    el: (
      <>
        <circle cx="150" cy="205" r="58" />
        <circle cx="150" cy="205" r="46" strokeWidth="1" />
        <text x="150" y="211" textAnchor="middle" fontSize="16" fontWeight="700" fill={accent} stroke="none" style={{ fontFamily: "var(--font-playfair), serif" }}>
          GNOSIS
        </text>
      </>
    ),
  },
  {
    key: "toms",
    from: { x: 0, y: -160, r: 0 },
    el: (
      <>
        <ellipse cx="118" cy="122" rx="24" ry="8" />
        <path d="M94 122 v24 a24 8 0 0 0 48 0 v-24" />
        <ellipse cx="182" cy="122" rx="24" ry="8" />
        <path d="M158 122 v24 a24 8 0 0 0 48 0 v-24" />
      </>
    ),
  },
  {
    key: "snare",
    from: { x: -180, y: 0, r: -30 },
    el: (
      <>
        <ellipse cx="62" cy="182" rx="30" ry="9" />
        <path d="M32 182 v22 a30 9 0 0 0 60 0 v-22" />
        <path d="M62 213 L48 262 M62 213 L76 262 M62 213 v49" strokeWidth="1.2" />
      </>
    ),
  },
  {
    key: "floor",
    from: { x: 180, y: 20, r: 30 },
    el: (
      <>
        <ellipse cx="242" cy="178" rx="32" ry="10" />
        <path d="M210 178 v52 a32 10 0 0 0 64 0 v-52" />
        <path d="M216 236 v26 M268 236 v26" strokeWidth="1.2" />
      </>
    ),
  },
  {
    key: "cymbals",
    from: { x: 0, y: -90, r: 25 },
    el: (
      <>
        <ellipse cx="44" cy="96" rx="36" ry="6" stroke={accent} transform="rotate(-10 44 96)" />
        <line x1="44" y1="98" x2="44" y2="172" strokeWidth="1.2" />
        <ellipse cx="258" cy="84" rx="38" ry="6" stroke={accent} transform="rotate(12 258 84)" />
        <line x1="258" y1="88" x2="258" y2="168" strokeWidth="1.2" />
      </>
    ),
  },
  {
    key: "sticks",
    from: { x: 120, y: -180, r: 120 },
    el: <path d="M118 40 L 172 96 M182 40 L 128 96" stroke={accent} strokeWidth="3" />,
  },
];

/* ── Saxophone ── */
const sax: ArtPart[] = [
  {
    key: "body",
    from: { x: -150, y: 80, r: -30 },
    el: (
      <path d="M160 70 C 168 72 172 80 172 92 L 176 214 C 178 252 156 276 122 274 C 90 272 76 248 86 228 L 100 204 M146 80 L 150 210 C 150 236 138 248 122 248 C 108 248 102 240 106 230" />
    ),
  },
  {
    key: "bell",
    from: { x: -120, y: 140, r: 60 },
    el: <path d="M100 204 C 84 196 66 200 60 210 C 74 214 84 222 86 228" stroke={accent} />,
  },
  {
    key: "neck",
    from: { x: 160, y: -120, r: 50 },
    el: <path d="M150 80 C 150 52 168 36 192 34 L 214 34 M 160 70 C 160 56 170 48 190 46 L 212 46" />,
  },
  {
    key: "mouthpiece",
    from: { x: 160, y: -60, r: -80 },
    el: <path d="M212 32 h22 l6 8 -6 8 h-22 z" stroke={accent} />,
  },
  {
    key: "keys",
    from: { x: 200, y: 60, r: 0 },
    el: (
      <>
        {[100, 122, 144, 166, 188].map((y) => (
          <circle key={y} cx="174" cy={y} r="5.5" />
        ))}
        <circle cx="130" cy="246" r="4" />
        <path d="M178 196 c10 4 12 14 6 22" strokeWidth="1.2" />
      </>
    ),
  },
];

/* ── Voice (studio microphone) ── */
const voice: ArtPart[] = [
  {
    key: "capsule",
    from: { x: 0, y: -180, r: 0 },
    el: (
      <>
        <rect x="122" y="40" width="56" height="96" rx="28" />
        {range(5).map((i) => (
          <line key={i} x1="128" x2="172" y1={60 + i * 14} y2={60 + i * 14} strokeWidth="1" />
        ))}
      </>
    ),
  },
  {
    key: "ring",
    from: { x: 160, y: 0, r: 90 },
    el: <rect x="116" y="130" width="68" height="12" rx="4" stroke={accent} />,
  },
  {
    key: "yoke",
    from: { x: -160, y: 20, r: -45 },
    el: <path d="M108 96 C 104 150 126 168 150 168 C 174 168 196 150 192 96" />,
  },
  {
    key: "stand",
    from: { x: 0, y: 180, r: 0 },
    el: <path d="M150 168 V 252 M112 262 C 124 250 176 250 188 262 Z" />,
  },
  {
    key: "waves",
    from: { x: 0, y: 0, r: 0 },
    el: (
      <g stroke={accent}>
        <path d="M96 70 C 84 82 84 102 96 114" />
        <path d="M78 58 C 60 78 60 106 78 126" />
        <path d="M204 70 C 216 82 216 102 204 114" />
        <path d="M222 58 C 240 78 240 106 222 126" />
      </g>
    ),
  },
];

export const instrumentArt: Record<string, ArtPart[]> = {
  Piano: piano,
  "Lead Guitar": guitar,
  "Bass Guitar": bass,
  Drums: drums,
  Saxophone: sax,
  Voicing: voice,
};
