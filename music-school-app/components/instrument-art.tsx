import type { ReactNode } from "react";

/**
 * Line drawings of each instrument, split into parts in the order a pen would
 * draw them. All drawn in a 300 x 300 viewBox with stroke="currentColor";
 * accent parts use the brand colour. Every outlined shape has pathLength={1}
 * so the .ia-art styles in globals.css can trace it from start to end; filled
 * shapes (stroke="none") fade in instead.
 */

export type ArtPart = {
  key: string;
  el: ReactNode;
};

const accent = "var(--primary)";
/** Outline width, in viewBox units. */
export const LINE = 2.4;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* ── Piano (grand, three-quarter front) ── */
const piano: ArtPart[] = [
  {
    key: "case",
    el: <path pathLength={1} d="M40 150 L40 118 C40 78 92 58 150 60 C 214 62 262 88 262 128 L262 150 Z" />,
  },
  {
    key: "lid",
    el: (
      <>
        <path pathLength={1} d="M44 116 L 196 30 C 232 34 256 58 258 92" />
        <line pathLength={1} x1="196" y1="30" x2="206" y2="96" stroke={accent} />
      </>
    ),
  },
  {
    key: "keybed",
    el: <rect pathLength={1} x="36" y="150" width="230" height="30" rx="3" />,
  },
  {
    key: "white-keys",
    el: (
      <>
        {range(22).map((i) => (
          <line pathLength={1} key={i} x1={46 + i * 10} y1="152" x2={46 + i * 10} y2="178" strokeWidth="1" />
        ))}
      </>
    ),
  },
  {
    key: "black-keys",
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
    el: (
      <>
        <path pathLength={1} d="M54 180 L58 252 M248 180 L244 252 M150 180 L150 236" />
        <path pathLength={1} d="M50 252 h16 M236 252 h16" />
      </>
    ),
  },
  {
    key: "pedals",
    el: <path pathLength={1} d="M138 236 h24 M142 244 h4 M150 244 h4 M158 244 h4" stroke={accent} />,
  },
];

/* ── Electric guitar (reuses a 400 x 1000 drawing, scaled) ── */
const G = (children: ReactNode, scale = 0.29, dx = 92, dy = 6) => (
  <g transform={`translate(${dx} ${dy}) scale(${scale})`} strokeWidth={LINE / scale}>{children}</g>
);
const guitarBody =
  "M200 560 C 250 560 262 520 292 514 C 334 507 350 560 334 612 C 322 650 302 668 320 704 C 348 756 372 806 362 864 C 350 934 282 964 200 964 C 118 964 50 934 38 864 C 28 806 52 756 80 704 C 98 668 78 650 66 612 C 50 560 66 507 108 514 C 138 520 150 560 200 560 Z";

const guitar: ArtPart[] = [
  { key: "body", el: G(<path pathLength={1} d={guitarBody} />) },
  {
    key: "guard",
    el: G(
      <path pathLength={1}
        d="M150 600 C 186 588 232 590 262 604 C 276 640 272 690 290 740 C 306 790 294 850 252 880 C 222 900 168 900 140 884 C 112 866 108 826 120 790 C 134 748 122 690 128 650 C 132 624 138 608 150 600 Z"
        stroke={accent}
      />
    ),
  },
  {
    key: "neck",
    el: G(
      <>
        <rect pathLength={1} x="181" y="176" width="38" height="430" rx="4" />
        {range(14).map((i) => (
          <line pathLength={1} key={i} x1="182" x2="218" y1={200 + i * 27 - i * i * 0.6} y2={200 + i * 27 - i * i * 0.6} strokeWidth="3" />
        ))}
      </>
    ),
  },
  {
    key: "head",
    el: G(
      <>
        <path pathLength={1} d="M183 180 L 170 70 C 168 44 184 28 200 28 C 216 28 232 44 230 70 L 217 180 Z" />
        {[62, 100, 138].map((y) => (
          <g key={y}>
            <circle pathLength={1} cx="152" cy={y} r="9" />
            <circle pathLength={1} cx="248" cy={y} r="9" />
          </g>
        ))}
      </>
    ),
  },
  {
    key: "pickups",
    el: G(
      <>
        <rect pathLength={1} x="166" y="672" width="68" height="20" rx="6" />
        <rect pathLength={1} x="166" y="748" width="68" height="20" rx="6" />
      </>
    ),
  },
  {
    key: "bridge",
    el: G(
      <>
        <rect pathLength={1} x="164" y="830" width="72" height="24" rx="3" />
        {[
          [270, 804],
          [282, 840],
          [262, 868],
        ].map(([cx, cy]) => (
          <circle pathLength={1} key={cx} cx={cx} cy={cy} r="11" />
        ))}
      </>
    ),
  },
  {
    key: "strings",
    el: G(
      <>
        {range(6).map((i) => (
          <line pathLength={1} key={i} x1={187.5 + i * 5} y1="176" x2={177 + i * 9.2} y2="838" stroke={accent} strokeWidth="3" />
        ))}
      </>
    ),
  },
];

/* ── Bass guitar: longer neck, four strings, one big pickup ── */
const bass: ArtPart[] = [
  { key: "body", el: G(<path pathLength={1} d={guitarBody} />, 0.27, 96, 30) },
  {
    key: "neck",
    el: G(
      <>
        <rect pathLength={1} x="182" y="40" width="36" height="570" rx="4" />
        {range(16).map((i) => (
          <line pathLength={1} key={i} x1="183" x2="217" y1={70 + i * 32 - i * i * 0.7} y2={70 + i * 32 - i * i * 0.7} strokeWidth="3" />
        ))}
      </>,
      0.27,
      96,
      30
    ),
  },
  {
    key: "head",
    el: G(
      <>
        <path pathLength={1} d="M184 44 L 176 -60 C 176 -84 196 -96 214 -92 C 230 -88 232 -70 226 -56 L 216 44 Z" />
        {[-60, -30, 0, 30].map((y) => (
          <circle pathLength={1} key={y} cx="248" cy={y} r="10" />
        ))}
      </>,
      0.27,
      96,
      30
    ),
  },
  {
    key: "pickup",
    el: G(<rect pathLength={1} x="160" y="700" width="80" height="30" rx="8" stroke={accent} />, 0.27, 96, 30),
  },
  {
    key: "bridge",
    el: G(
      <>
        <rect pathLength={1} x="160" y="830" width="80" height="28" rx="3" />
        <circle pathLength={1} cx="280" cy="820" r="12" />
        <circle pathLength={1} cx="270" cy="860" r="12" />
      </>,
      0.27,
      96,
      30
    ),
  },
  {
    key: "strings",
    el: G(
      <>
        {range(4).map((i) => (
          <line pathLength={1} key={i} x1={189 + i * 7.5} y1="40" x2={178 + i * 14.5} y2="840" stroke={accent} strokeWidth="4" />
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
    el: (
      <>
        <circle pathLength={1} cx="150" cy="205" r="58" />
        <circle pathLength={1} cx="150" cy="205" r="46" strokeWidth="1" />
        <text x="150" y="211" textAnchor="middle" fontSize="16" fontWeight="700" fill={accent} stroke="none" style={{ fontFamily: "var(--font-playfair), serif" }}>
          GNOSIS
        </text>
      </>
    ),
  },
  {
    key: "toms",
    el: (
      <>
        <ellipse pathLength={1} cx="118" cy="122" rx="24" ry="8" />
        <path pathLength={1} d="M94 122 v24 a24 8 0 0 0 48 0 v-24" />
        <ellipse pathLength={1} cx="182" cy="122" rx="24" ry="8" />
        <path pathLength={1} d="M158 122 v24 a24 8 0 0 0 48 0 v-24" />
      </>
    ),
  },
  {
    key: "snare",
    el: (
      <>
        <ellipse pathLength={1} cx="62" cy="182" rx="30" ry="9" />
        <path pathLength={1} d="M32 182 v22 a30 9 0 0 0 60 0 v-22" />
        <path pathLength={1} d="M62 213 L48 262 M62 213 L76 262 M62 213 v49" strokeWidth="1.2" />
      </>
    ),
  },
  {
    key: "floor",
    el: (
      <>
        <ellipse pathLength={1} cx="242" cy="178" rx="32" ry="10" />
        <path pathLength={1} d="M210 178 v52 a32 10 0 0 0 64 0 v-52" />
        <path pathLength={1} d="M216 236 v26 M268 236 v26" strokeWidth="1.2" />
      </>
    ),
  },
  {
    key: "cymbals",
    el: (
      <>
        <ellipse pathLength={1} cx="44" cy="96" rx="36" ry="6" stroke={accent} transform="rotate(-10 44 96)" />
        <line pathLength={1} x1="44" y1="98" x2="44" y2="172" strokeWidth="1.2" />
        <ellipse pathLength={1} cx="258" cy="84" rx="38" ry="6" stroke={accent} transform="rotate(12 258 84)" />
        <line pathLength={1} x1="258" y1="88" x2="258" y2="168" strokeWidth="1.2" />
      </>
    ),
  },
  {
    key: "sticks",
    el: <path pathLength={1} d="M118 40 L 172 96 M182 40 L 128 96" stroke={accent} strokeWidth="3" />,
  },
];

/* ── Saxophone ── */
const sax: ArtPart[] = [
  {
    key: "body",
    el: (
      <path pathLength={1} d="M160 70 C 168 72 172 80 172 92 L 176 214 C 178 252 156 276 122 274 C 90 272 76 248 86 228 L 100 204 M146 80 L 150 210 C 150 236 138 248 122 248 C 108 248 102 240 106 230" />
    ),
  },
  {
    key: "bell",
    el: <path pathLength={1} d="M100 204 C 84 196 66 200 60 210 C 74 214 84 222 86 228" stroke={accent} />,
  },
  {
    key: "neck",
    el: <path pathLength={1} d="M150 80 C 150 52 168 36 192 34 L 214 34 M 160 70 C 160 56 170 48 190 46 L 212 46" />,
  },
  {
    key: "mouthpiece",
    el: <path pathLength={1} d="M212 32 h22 l6 8 -6 8 h-22 z" stroke={accent} />,
  },
  {
    key: "keys",
    el: (
      <>
        {[100, 122, 144, 166, 188].map((y) => (
          <circle pathLength={1} key={y} cx="174" cy={y} r="5.5" />
        ))}
        <circle pathLength={1} cx="130" cy="246" r="4" />
        <path pathLength={1} d="M178 196 c10 4 12 14 6 22" strokeWidth="1.2" />
      </>
    ),
  },
];

/* ── Voice (studio microphone) ── */
const voice: ArtPart[] = [
  {
    key: "capsule",
    el: (
      <>
        <rect pathLength={1} x="122" y="40" width="56" height="96" rx="28" />
        {range(5).map((i) => (
          <line pathLength={1} key={i} x1="128" x2="172" y1={60 + i * 14} y2={60 + i * 14} strokeWidth="1" />
        ))}
      </>
    ),
  },
  {
    key: "ring",
    el: <rect pathLength={1} x="116" y="130" width="68" height="12" rx="4" stroke={accent} />,
  },
  {
    key: "yoke",
    el: <path pathLength={1} d="M108 96 C 104 150 126 168 150 168 C 174 168 196 150 192 96" />,
  },
  {
    key: "stand",
    el: <path pathLength={1} d="M150 168 V 252 M112 262 C 124 250 176 250 188 262 Z" />,
  },
  {
    key: "waves",
    el: (
      <g stroke={accent}>
        <path pathLength={1} d="M96 70 C 84 82 84 102 96 114" />
        <path pathLength={1} d="M78 58 C 60 78 60 106 78 126" />
        <path pathLength={1} d="M204 70 C 216 82 216 102 204 114" />
        <path pathLength={1} d="M222 58 C 240 78 240 106 222 126" />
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
