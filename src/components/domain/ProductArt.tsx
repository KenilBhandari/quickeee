import { useId } from "react";
import type { ArtMotif } from "@/types";

/**
 * Product artwork: bold local SVG posters drawn per product (motif + palette).
 *
 * Why not stock photos? The brief bans broken images and generic template
 * looks; a consistent illustrated system is unbreakable (no network, no 404s),
 * loads instantly, and looks deliberately ours. Three "frames" per product
 * (main / zoom / duotone) power the hover-cycle on cards and the swipe dots.
 * Decorative only — cards always carry the product name as real text.
 */

const INK = "#1A1712";
const PAPER = "#FFF6E9";

type Palette = [string, string, string];

function Motif({ motif, mid, pop, ink }: { motif: ArtMotif; mid: string; pop: string; ink: string }) {
  const s = { stroke: ink, strokeWidth: 7, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (motif) {
    case "jacket":
      return (
        <g {...s}>
          <path d="M168 66 L232 66 L258 104 L244 238 L156 238 L142 104 Z" fill={mid} />
          <path d="M168 66 L200 98 L232 66 L224 54 L176 54 Z" fill={pop} />
          <path d="M200 98 V238" stroke={PAPER} strokeWidth={5} />
          <rect x="166" y="178" width="24" height="30" fill={ink} stroke="none" />
          <rect x="210" y="178" width="24" height="30" fill={ink} stroke="none" />
          <path d="M150 118 L172 138 M250 118 L228 138" stroke={ink} strokeWidth={5} fill="none" />
        </g>
      );
    case "patch":
      return (
        <g {...s}>
          <circle cx="158" cy="124" r="40" fill={mid} />
          <circle cx="158" cy="124" r="30" fill="none" stroke={PAPER} strokeWidth={4} strokeDasharray="7 6" />
          <circle cx="246" cy="106" r="32" fill={pop} />
          <circle cx="246" cy="106" r="22" fill="none" stroke={PAPER} strokeWidth={4} strokeDasharray="7 6" />
          <circle cx="204" cy="192" r="36" fill={PAPER} />
          <path d="M204 168 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2 Z" fill={pop} stroke="none" />
        </g>
      );
    case "dish":
      return (
        <g {...s}>
          <path d="M98 78 Q200 196 302 78 Q200 128 98 78 Z" fill={mid} />
          <path d="M200 126 V52 M200 52 L150 86 M200 52 L250 86" strokeWidth={5} fill="none" />
          <circle cx="200" cy="48" r="13" fill={pop} />
          <path d="M200 150 V216 M158 238 H242" fill="none" />
          <path d="M288 58 a34 34 0 0 1 14 26 M302 38 a54 54 0 0 1 22 42" stroke={pop} fill="none" strokeWidth={6} />
        </g>
      );
    case "rock":
      return (
        <g {...s}>
          <path d="M128 196 L150 108 L196 70 L262 84 L286 150 L262 206 L182 220 Z" fill={mid} />
          <circle cx="184" cy="128" r="15" fill={PAPER} strokeWidth={5} />
          <circle cx="232" cy="168" r="12" fill={PAPER} strokeWidth={5} />
          <circle cx="170" cy="184" r="8" fill={ink} stroke="none" />
          <path d="M286 84 l14 -18 M262 70 l4 -20" stroke={pop} strokeWidth={6} fill="none" />
        </g>
      );
    case "starmap":
      return (
        <g {...s}>
          <circle cx="296" cy="74" r="26" fill={pop} stroke="none" />
          <circle cx="306" cy="66" r="22" fill="#14213A" stroke="none" />
          <polyline points="104,196 150,142 188,166 232,104 268,124 306,84" fill="none" stroke={PAPER} strokeWidth={4} />
          {[
            [104, 196], [150, 142], [188, 166], [232, 104], [268, 124],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={x === 232 ? 9 : 6} fill={pop} stroke="none" />
          ))}
          {[[120, 92], [176, 76], [250, 188], [96, 140], [286, 176]].map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y - 8} v16 M${x - 8} ${y} h16`} stroke={PAPER} strokeWidth={3} fill="none" />
          ))}
        </g>
      );
    case "snack":
      return (
        <g {...s}>
          <path d="M152 70 h96 v8 l-8 8 8 8 v122 l-8 8 8 8 v8 h-96 v-8 l8 -8 -8 -8 V94 l8 -8 -8 -8 Z" fill={mid} />
          <circle cx="200" cy="140" r="32" fill={PAPER} />
          <path d="M200 118 l6 13 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2 Z" fill={pop} stroke="none" />
          <path d="M176 196 h48" stroke={PAPER} strokeWidth={5} />
          <circle cx="244" cy="96" r="10" fill={PAPER} strokeWidth={4} />
        </g>
      );
    case "lamp":
      return (
        <g {...s}>
          <circle cx="200" cy="62" r="17" fill={pop} />
          <path d="M200 30 v-8 M172 40 l-10 -10 M228 40 l10 -10" stroke={pop} strokeWidth={5} fill="none" />
          <rect x="112" y="94" width="176" height="104" rx="12" fill={mid} />
          {[142, 176, 210, 244].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 112 V142`} stroke={PAPER} strokeWidth={5} />
              <circle cx={x} cy={i % 2 ? 150 : 120} r="9" fill={i % 2 ? PAPER : pop} strokeWidth={4} />
            </g>
          ))}
          <rect x="140" y="166" width="120" height="16" fill={ink} stroke="none" />
          <path d="M164 198 L142 232 H258 L236 198" fill="none" />
        </g>
      );
    case "telescope":
      return (
        <g {...s}>
          <polygon points="122,168 272,66 296,94 146,198" fill={mid} />
          <polygon points="140,172 262,86 274,102 152,190" fill={pop} stroke="none" opacity={0.85} />
          <rect x="104" y="176" width="26" height="20" rx="5" fill={ink} transform="rotate(-34 117 186)" />
          <circle cx="196" cy="160" r="13" fill={PAPER} />
          <path d="M196 172 L150 244 M196 172 V250 M196 172 L246 244" fill="none" />
        </g>
      );
    case "headphones":
      return (
        <g {...s}>
          <path d="M136 176 V138 A64 64 0 0 1 264 138 V176" fill="none" stroke={ink} strokeWidth={13} />
          <path d="M136 176 V138 A64 64 0 0 1 264 138 V176" fill="none" stroke={mid} strokeWidth={6} />
          <rect x="114" y="156" width="46" height="76" rx="18" fill={mid} />
          <rect x="240" y="156" width="46" height="76" rx="18" fill={mid} />
          <rect x="128" y="176" width="18" height="36" rx="9" fill={pop} stroke="none" />
          <rect x="254" y="176" width="18" height="36" rx="9" fill={pop} stroke="none" />
          <path d="M268 158 L306 66" strokeWidth={5} fill="none" />
          <circle cx="308" cy="62" r="8" fill={pop} />
          <path d="M292 44 a20 20 0 0 1 16 12" stroke={pop} strokeWidth={5} fill="none" />
        </g>
      );
    case "clock":
      return (
        <g {...s}>
          <path d="M200 42 C236 78 244 128 240 182 L160 182 C156 128 164 78 200 42 Z" fill={mid} />
          <polygon points="162,150 128,196 164,196" fill={pop} />
          <polygon points="238,150 272,196 236,196" fill={pop} />
          <circle cx="200" cy="118" r="27" fill={PAPER} />
          <path d="M200 118 V100 M200 118 L214 126" stroke={ink} strokeWidth={5} fill="none" />
          <path d="M186 196 h28 M178 212 h44" strokeWidth={6} fill="none" />
          <circle cx="200" cy="64" r="7" fill={pop} stroke="none" />
        </g>
      );
    case "boots":
      return (
        <g {...s}>
          <path d="M158 52 h54 v108 l52 30 q14 8 12 24 v16 H146 v-18 l12 -52 Z" fill={mid} />
          <rect x="146" y="230" width="130" height="18" rx="6" fill={ink} />
          <rect x="152" y="52" width="66" height="22" fill={pop} />
          <path d="M162 248 v-10 M188 248 v-10 M214 248 v-10 M240 248 v-10" stroke={PAPER} strokeWidth={4} />
          <path d="M172 96 h34 M172 122 h34" stroke={PAPER} strokeWidth={6} />
        </g>
      );
    case "battery":
      return (
        <g {...s}>
          <circle cx="200" cy="64" r="20" fill={pop} />
          <path d="M200 28 v-8 M164 44 l-8 -8 M236 44 l8 -8 M158 70 H146 M254 70 H242" stroke={pop} strokeWidth={5} fill="none" />
          <rect x="116" y="108" width="164" height="104" rx="16" fill={mid} />
          <rect x="282" y="140" width="16" height="40" rx="4" fill={ink} />
          {[134, 172, 210].map((x) => (
            <rect key={x} x={x} y="132" width="26" height="56" rx="5" fill={pop} stroke="none" />
          ))}
          <rect x="248" y="132" width="26" height="56" rx="5" fill="none" stroke={PAPER} strokeWidth={4} />
        </g>
      );
    case "bottle":
      return (
        <g {...s}>
          <path d="M182 66 h36 v30 c18 10 26 24 26 44 v84 a14 14 0 0 1 -14 14 h-60 a14 14 0 0 1 -14 -14 v-84 c0 -20 8 -34 26 -44 Z" fill={mid} />
          <rect x="176" y="44" width="48" height="24" rx="6" fill={pop} />
          <path d="M156 156 q22 -14 44 0 t44 0 v26 q-22 14 -44 0 t-44 0 Z" fill={PAPER} stroke="none" />
          <path d="M176 106 v104" stroke={PAPER} strokeWidth={6} />
        </g>
      );
    case "tee":
      return (
        <g {...s}>
          <path d="M170 68 L132 82 L104 138 L146 158 L146 242 L254 242 L254 158 L296 138 L268 82 L230 68 Q200 94 170 68 Z" fill={mid} />
          <ellipse cx="200" cy="168" rx="62" ry="20" fill="none" stroke={pop} strokeWidth={6} transform="rotate(-10 200 168)" />
          <circle cx="246" cy="152" r="11" fill={pop} stroke="none" />
          <circle cx="200" cy="168" r="9" fill={PAPER} stroke="none" />
        </g>
      );
    case "chai":
      return (
        <g {...s}>
          <path d="M148 118 h104 l-9 84 a14 14 0 0 1 -14 12 h-58 a14 14 0 0 1 -14 -12 Z" fill={mid} />
          <ellipse cx="200" cy="118" rx="52" ry="11" fill={pop} />
          <path d="M252 134 q34 6 26 36 q-6 22 -32 22" fill="none" />
          <path d="M182 92 q10 -14 0 -28 M206 92 q10 -14 0 -28 M228 92 q8 -12 0 -24" stroke={ink} strokeWidth={5} fill="none" />
          <ellipse cx="200" cy="232" rx="72" ry="12" fill={PAPER} />
          <path d="M200 140 l5 10 11 1 -8 8 2 11 -10 -6 -10 6 2 -11 -8 -8 11 -1 Z" fill={PAPER} stroke="none" />
        </g>
      );
    case "hoodie":
      return (
        <g {...s}>
          <path d="M160 92 Q200 28 240 92 L226 116 Q200 82 174 116 Z" fill={pop} />
          <path d="M150 108 L250 108 L262 242 L138 242 Z" fill={mid} />
          <path d="M186 116 v26 M214 116 v26" stroke={PAPER} strokeWidth={6} />
          <polygon points="172,242 182,196 218,196 228,242" fill={PAPER} strokeWidth={5} />
          <path d="M150 140 L136 196 M250 140 L264 196" strokeWidth={6} fill="none" />
        </g>
      );
    case "rover":
      return (
        <g {...s}>
          <rect x="122" y="128" width="156" height="56" rx="12" fill={mid} />
          <rect x="150" y="108" width="90" height="24" rx="6" fill={pop} />
          <path d="M232 132 V78" fill="none" />
          <rect x="210" y="56" width="44" height="28" rx="7" fill={ink} />
          <circle cx="232" cy="70" r="8" fill={pop} stroke="none" />
          <path d="M150 184 L146 202 M200 184 V206 M250 184 L254 202" strokeWidth={6} fill="none" />
          {[146, 200, 254].map((x) => (
            <g key={x}>
              <circle cx={x} cy={212} r="24" fill={ink} />
              <circle cx={x} cy={212} r="9" fill={pop} stroke="none" />
            </g>
          ))}
          <path d="M96 240 h60 M176 244 h54 M252 240 h52" stroke={pop} strokeWidth={6} fill="none" />
        </g>
      );
    case "blanket":
      return (
        <g {...s}>
          <path d="M116 196 h176 v34 q0 14 -14 14 H130 q-14 0 -14 -14 Z" fill={pop} />
          <path d="M128 162 h176 v36 H128 Z" fill="#31466b" />
          <path d="M140 128 h176 v36 H140 Z" fill={mid} />
          <path d="M152 94 h176 v36 H152 Z" fill="#31466b" />
          <circle cx="196" cy="112" r="4" fill={PAPER} stroke="none" />
          <circle cx="244" cy="122" r="4" fill={PAPER} stroke="none" />
          <circle cx="286" cy="108" r="4" fill={PAPER} stroke="none" />
          <polyline points="196,112 244,122 286,108" fill="none" stroke={PAPER} strokeWidth={3} />
          <circle cx="180" cy="180" r="4" fill={PAPER} stroke="none" />
          <circle cx="262" cy="174" r="4" fill={PAPER} stroke="none" />
          <polygon points="316,128 330,150 316,172 302,150" fill={pop} />
        </g>
      );
  }
}

export function ProductArt({
  motif,
  palette,
  variant = 0,
  title,
}: {
  motif: ArtMotif;
  palette: Palette;
  variant?: 0 | 1 | 2;
  title?: string;
}) {
  const [bg, mid, pop] = palette;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const dotsId = `dots${uid}`;
  const stripesId = `stripes${uid}`;
  const dark = motif === "starmap" || motif === "blanket";
  const ink = variant === 2 ? PAPER : dark ? PAPER : INK;
  const bgFill = variant === 2 ? mid : bg;
  const midFill = variant === 2 ? bg : mid;
  const popFill = variant === 2 ? PAPER : pop;

  return (
    <svg
      className="product-art"
      viewBox="0 0 400 300"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <pattern id={dotsId} width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2.4" fill={ink} opacity="0.16" />
        </pattern>
        <pattern id={stripesId} width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="18" fill={ink} opacity="0.13" />
        </pattern>
      </defs>
      <rect width="400" height="300" fill={bgFill} />
      <rect width="400" height="300" fill={`url(#${variant === 1 ? stripesId : dotsId})`} />
      <g transform={variant === 1 ? "translate(-46 -34) scale(1.23)" : undefined}>
        {/* orbit ring tying the whole system together */}
        <ellipse
          cx="200"
          cy="152"
          rx="158"
          ry="56"
          fill="none"
          stroke={ink}
          strokeWidth="3"
          strokeDasharray="2 10"
          opacity="0.55"
          transform="rotate(-11 200 152)"
        />
        <circle cx="332" cy="102" r="6" fill={popFill} stroke={ink} strokeWidth="3" />
        <Motif motif={motif} mid={midFill} pop={popFill} ink={ink} />
      </g>
      {/* corner registration marks — print-shop flavour */}
      <path d="M14 26 V14 H26 M374 14 H386 V26 M386 274 V286 H374 M26 286 H14 V274" stroke={ink} strokeWidth="3" fill="none" opacity="0.6" />
    </svg>
  );
}
