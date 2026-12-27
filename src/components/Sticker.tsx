import { stickerLabel, type StickerKey } from "@/lib/stickers";

type Eyes = "open" | "happy" | "stars" | "hearts" | "wide" | "sleepy" | "squint" | "sad" | "wink" | "flat";
type Mouth = "smile" | "big" | "o" | "sad" | "flat" | "wavy";
interface Look { body: string; dark: string; eyes: Eyes; mouth: Mouth; text: string; color: string; extra?: React.ReactNode; tilt?: number }

const INK = "#14202c";
const PINK = "#ff5f93";
const heart = (x: number, y: number, s: number, fill = PINK) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 5C-6 1-8-2-8-5a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 3-2 6-8 10Z" fill={fill} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />;
const star = (x: number, y: number, s: number, fill = "#ffd84d") => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-9 2.6-3 9-2.4 4.2 1.9 5.6 8.2 0 4.9-5.6 8.2-4.2 1.9-9-2.4-2.6-3Z" fill={fill} strokeLinejoin="round" />;
const drop = (x: number, y: number, s = 1) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-11C5-4 7 0 7 3a7 7 0 0 1-14 0c0-3 2-7 7-14Z" fill="#8fdcff" stroke="#fff" strokeWidth="2" />;
const word = (x: number, y: number, size: number, t: string, fill: string, r = 0) => <text x={x} y={y} fontSize={size} transform={`rotate(${r} ${x} ${y})`} fill={fill} stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round" fontWeight="900" textAnchor="middle">{t}</text>;

const LOOKS: Record<StickerKey, Look> = {
  bora: { body: "#66c0f4", dark: "#3c93c9", eyes: "stars", mouth: "big", text: "BORA!", color: "#1f7fc0", tilt: -5, extra: <g stroke="#ffb23e" strokeWidth="6" strokeLinecap="round"><path d="M22 42 10 30M38 28 32 13M178 42l12-12M162 28l6-15" /></g> },
  quero: { body: "#ff8fb4", dark: "#e0608c", eyes: "hearts", mouth: "smile", text: "QUERO!", color: "#e23a74", tilt: 4, extra: <>{heart(28, 34, 1.7)}{heart(174, 26, 2.2)}{heart(152, 12, 1.1)}</> },
  compra: { body: "#ffd45c", dark: "#d9a21f", eyes: "open", mouth: "big", text: "COMPRA LOGO", color: "#c07800", extra: <><circle cx="172" cy="34" r="19" fill="#7bd88f" stroke="#fff" strokeWidth="4" />{<text x="172" y="42" fontSize="22" fontWeight="900" textAnchor="middle" fill="#14522a">R$</text>}{star(26, 30, 1.2)}</> },
  promo: { body: "#a4d94a", dark: "#6f9f1e", eyes: "stars", mouth: "big", text: "PROMOÇÃO!", color: "#4f7f0c", tilt: -3, extra: <g transform="rotate(10 164 30)"><rect x="132" y="10" width="62" height="34" rx="9" fill="#4c6b22" stroke="#fff" strokeWidth="4" /><text x="163" y="35" fontSize="22" fontWeight="900" textAnchor="middle" fill="#beee11">-90%</text></g> },
  caro: { body: "#ffa562", dark: "#d97428", eyes: "wide", mouth: "o", text: "TÁ CARO", color: "#c8500c", tilt: 3, extra: <>{drop(26, 46, 1.3)}{drop(176, 40, 1.1)}</> },
  topo: { body: "#7bd88f", dark: "#45a55c", eyes: "wink", mouth: "smile", text: "TOPO!", color: "#1f8a3f", tilt: -4, extra: <><circle cx="170" cy="32" r="20" fill="#2fae55" stroke="#fff" strokeWidth="4" /><path d="m160 32 7 8 13-15" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></> },
  kkk: { body: "#ffe066", dark: "#d6ae1b", eyes: "squint", mouth: "big", text: "KKKKKK", color: "#b07a00", tilt: -7, extra: <>{drop(40, 88, 1)}{drop(160, 88, 1)}</> },
  gg: { body: "#b48cff", dark: "#8458d8", eyes: "happy", mouth: "big", text: "GG", color: "#6c3bd0", extra: <><rect x="18" y="26" width="13" height="13" rx="3" fill="#7bd88f" transform="rotate(20 24 32)" /><rect x="168" y="18" width="13" height="13" rx="3" fill="#66c0f4" transform="rotate(-24 174 24)" /><circle cx="50" cy="14" r="6" fill={PINK} /><circle cx="150" cy="10" r="6" fill="#ffb23e" />{star(188, 52, 1)}{star(12, 62, 0.9)}</> },
  jatemos: { body: "#5fd0c5", dark: "#309a90", eyes: "happy", mouth: "smile", text: "JÁ TEMOS", color: "#14786e", extra: <><rect x="150" y="10" width="42" height="42" rx="12" fill="#17806f" stroke="#fff" strokeWidth="4" /><path d="m160 31 8 9 14-17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></> },
  hojenao: { body: "#9fb1c1", dark: "#6d8294", eyes: "flat", mouth: "flat", text: "HOJE NÃO", color: "#465a6c", tilt: 2, extra: <>{word(168, 38, 30, "...", "#465a6c")}</> },
  cade: { body: "#8fa8ff", dark: "#5c78dc", eyes: "sad", mouth: "sad", text: "CADÊ VOCÊS?", color: "#3a55c0", extra: <>{word(30, 46, 40, "?", "#5c78dc", -16)}{word(170, 40, 48, "?", "#5c78dc", 14)}</> },
  soumais: { body: "#7f8df0", dark: "#4f5cc4", eyes: "sleepy", mouth: "wavy", text: "SÓ MAIS UMA", color: "#3a45a8", tilt: -2, extra: <>{word(150, 40, 24, "z", "#4f5cc4", 8)}{word(170, 28, 32, "z", "#4f5cc4", 8)}</> },
};

const side = (f: (x: number, left: boolean) => React.ReactNode) => <>{f(80, true)}{f(120, false)}</>;

function EyesOf({ kind }: { kind: Eyes }) {
  const line = { fill: "none", stroke: INK, strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const ball = (x: number) => <><circle cx={x} cy="70" r="9" fill={INK} /><circle cx={x + 3} cy="67" r="3" fill="#fff" /></>;
  switch (kind) {
    case "open": return side((x) => <g key={x}>{ball(x)}</g>);
    case "happy": return side((x) => <path key={x} d={`M${x - 10} 74q10-14 20 0`} {...line} />);
    case "stars": return side((x) => <g key={x}>{star(x, 70, 1.45, "#fff36b")}<path transform={`translate(${x} 70) scale(1.45)`} d="M0-9 2.6-3 9-2.4 4.2 1.9 5.6 8.2 0 4.9-5.6 8.2-4.2 1.9-9-2.4-2.6-3Z" fill="none" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" /></g>);
    case "hearts": return side((x) => <g key={x}>{heart(x, 72, 1.8, "#e8245f")}</g>);
    case "wide": return side((x) => <g key={x}><circle cx={x} cy="70" r="14" fill="#fff" stroke={INK} strokeWidth="4" /><circle cx={x} cy="71" r="4.5" fill={INK} /></g>);
    case "sleepy": return side((x) => <g key={x}><path d={`M${x - 11} 70h22a11 11 0 0 1-22 0Z`} fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><circle cx={x} cy="74" r="4" fill={INK} /></g>);
    case "squint": return side((x, l) => <path key={x} d={l ? `M${x - 9} 62l16 8-16 8` : `M${x + 9} 62l-16 8 16 8`} {...line} />);
    case "sad": return side((x, l) => <g key={x}>{ball(x)}<path d={l ? `M${x - 13} 58l18-7` : `M${x + 13} 58l-18-7`} {...line} strokeWidth="5" /></g>);
    case "wink": return <>{ball(80)}<path d="M110 74q10-14 20 0" {...line} /></>;
    case "flat": return side((x) => <path key={x} d={`M${x - 10} 70h20`} {...line} />);
  }
}

function MouthOf({ kind }: { kind: Mouth }) {
  const line = { fill: "none", stroke: INK, strokeWidth: 5.5, strokeLinecap: "round" } as const;
  switch (kind) {
    case "smile": return <path d="M88 88q12 12 24 0" {...line} />;
    case "big": return <><path d="M84 86h32c0 14-7 21-16 21s-16-7-16-21Z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" /><path d="M91 101c5-5 13-5 18 0-2 4-5 5-9 5s-7-1-9-5Z" fill={PINK} /></>;
    case "o": return <ellipse cx="100" cy="97" rx="8" ry="10" fill={INK} />;
    case "sad": return <path d="M89 98q11-11 22 0" {...line} />;
    case "flat": return <path d="M90 94h20" {...line} />;
    case "wavy": return <path d="M86 94q5-6 9.5 0t9.5 0 9.5 0" {...line} />;
  }
}

const PAD = "M10.2 7h11.6c4.3 0 6.6 3 7.3 7.2l.8 5.4c.5 3-1.2 5.4-3.7 5.4-1.7 0-2.9-.9-3.9-2.3l-1.3-1.8a2 2 0 0 0-1.6-.8h-4.8a2 2 0 0 0-1.6.8l-1.3 1.8C8.7 24.1 7.5 25 5.8 25c-2.5 0-4.2-2.4-3.7-5.4l.8-5.4C3.6 10 5.9 7 10.2 7Z";

/** O controle da logo com cara, em várias situações. */
export default function Sticker({ name }: { name: StickerKey }) {
  const l = LOOKS[name];
  const size = l.text.length > 9 ? 24 : l.text.length > 6 ? 32 : 40;
  return (
    <svg className="sticker" viewBox="0 0 200 200" role="img" aria-label={stickerLabel(name)}>
      <g transform={`rotate(${l.tilt ?? 0} 100 90)`}>
        <g transform="translate(-4 -14) scale(6.5)">
          <path d={PAD} fill="#fff" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
          <path d={PAD} fill={l.dark} />
          <path d={PAD} fill={l.body} transform="translate(0 -.7)" />
        </g>
        <path d="M36 70v18M27 79h18" stroke={l.dark} strokeWidth="7" strokeLinecap="round" />
        <circle cx="158" cy="86" r="6" fill={l.dark} /><circle cx="170" cy="74" r="6" fill={l.dark} />
        <g transform="translate(0 -4)"><ellipse cx="64" cy="88" rx="8" ry="5" fill={PINK} opacity=".45" /><ellipse cx="136" cy="88" rx="8" ry="5" fill={PINK} opacity=".45" /><EyesOf kind={l.eyes} /><MouthOf kind={l.mouth} /></g>
      </g>
      {l.extra}
      <text x="100" y="186" fontSize={size} textAnchor="middle" fontWeight="900" letterSpacing="-.5" fill={l.color} stroke="#fff" strokeWidth="9" paintOrder="stroke" strokeLinejoin="round">{l.text}</text>
    </svg>
  );
}
