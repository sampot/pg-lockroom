/**
 * 場景插畫：程式繪製的地下室向量圖（純字串輸出，可單測）。
 * viewBox 一律 0 0 320 200，與 `content.js` 的熱點百分比座標對應。
 */

export const ART_WIDTH = 320;
export const ART_HEIGHT = 200;

const DEFS = `
<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#16222a"/>
    <stop offset="1" stop-color="#080e12"/>
  </linearGradient>
  <linearGradient id="brasswall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1d2a24"/>
    <stop offset="1" stop-color="#090f0d"/>
  </linearGradient>
  <linearGradient id="redwall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a1418"/>
    <stop offset="1" stop-color="#0d0709"/>
  </linearGradient>
  <radialGradient id="lamp" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#e8bd63" stop-opacity=".34"/>
    <stop offset="1" stop-color="#e8bd63" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="safelight" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#e0483c" stop-opacity=".46"/>
    <stop offset="1" stop-color="#e0483c" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="doorlight" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#ffe9b0" stop-opacity=".85"/>
    <stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="vignette" cx=".5" cy=".45" r=".78">
    <stop offset=".52" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".76"/>
  </radialGradient>
</defs>`;

const frame = (body, fill = "url(#wall)") =>
  `<svg viewBox="0 0 ${ART_WIDTH} ${ART_HEIGHT}" role="img" preserveAspectRatio="none">${DEFS}` +
  `<rect width="320" height="200" fill="${fill}"/>${body}` +
  `<rect width="320" height="200" fill="url(#vignette)"/></svg>`;

const floor = (y, tone = "#070c10") =>
  `<rect x="0" y="${y}" width="320" height="${200 - y}" fill="${tone}"/>` +
  `<line x1="0" y1="${y}" x2="320" y2="${y}" stroke="#2e424c" stroke-width="1"/>`;

/** 磚縫／板縫，讓大片牆面不至於太空。 */
const seams = (rows, tone = "#1d2c34") =>
  rows
    .map((y) => `<line x1="0" y1="${y}" x2="320" y2="${y}" stroke="${tone}" stroke-width="1"/>`)
    .join("");

const gear = (cx, cy, r, teeth, tone) => {
  const spokes = Array.from({ length: teeth }, (_, i) => {
    const a = (i / teeth) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * r;
    const y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a) * (r + 4.5);
    const y2 = cy + Math.sin(a) * (r + 4.5);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${tone}" stroke-width="3"/>`;
  }).join("");
  return (
    spokes +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${tone}" stroke-width="3.5"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r * 0.34).toFixed(1)}" fill="none" stroke="${tone}" stroke-width="2"/>`
  );
};

const ART = {
  /* ---------- 工作間：暖黃吊燈、滿桌零件 ---------- */
  workshop: () =>
    frame(
      seams([44, 92]) +
        `<ellipse cx="150" cy="120" rx="120" ry="62" fill="url(#lamp)"/>` +
        floor(150) +
        // 吊燈
        `<line x1="150" y1="0" x2="150" y2="18" stroke="#3d5058" stroke-width="1.5"/>
        <path d="M132 18 h36 l9 13 h-54Z" fill="#243239" stroke="#7d8f97" stroke-width="1"/>
        <circle cx="150" cy="34" r="3.4" fill="#ffe6a8"/>` +
        // 藥櫃抽屜（左）
        `<rect x="22" y="58" width="34" height="46" fill="#131d24" stroke="#3d5058" stroke-width="1.5"/>
        <g stroke="#3d5058" stroke-width="1">
          <line x1="22" y1="73" x2="56" y2="73"/><line x1="22" y1="88" x2="56" y2="88"/>
        </g>
        <g fill="#8b9aa2"><rect x="34" y="64" width="10" height="2.5"/>
        <rect x="34" y="79" width="10" height="2.5"/><rect x="34" y="94" width="10" height="2.5"/></g>
        <rect x="26" y="104" width="26" height="46" fill="#0f171d" stroke="#2e424c"/>` +
        // 暗房門（左緣，紅牌）
        `<rect x="2" y="104" width="34" height="92" fill="#0a0d10" stroke="#3d5058" stroke-width="1.5"/>
        <rect x="6" y="110" width="26" height="38" fill="#101619" stroke="#25333a"/>
        <rect x="6" y="152" width="26" height="38" fill="#101619" stroke="#25333a"/>
        <rect x="9" y="120" width="20" height="9" rx="2" fill="#5d2320" stroke="#d8433a"/>
        <circle cx="30" cy="151" r="2.6" fill="#c8a24a"/>` +
        // 工作檯
        `<rect x="66" y="128" width="118" height="7" fill="#26333a" stroke="#4e646d" stroke-width="1"/>
        <rect x="72" y="135" width="8" height="15" fill="#1a242a"/>
        <rect x="170" y="135" width="8" height="15" fill="#1a242a"/>
        <g fill="#c8a24a">
          <circle cx="88" cy="124" r="5" opacity=".85"/><circle cx="104" cy="125" r="3" opacity=".7"/>
          <rect x="118" y="121" width="14" height="6" rx="1" opacity=".55"/>
          <circle cx="146" cy="124" r="4" opacity=".8"/>
        </g>
        <g stroke="#8b9aa2" stroke-width="1.4">
          <line x1="156" y1="127" x2="172" y2="120"/><line x1="158" y1="121" x2="174" y2="126"/>
        </g>
        <rect x="94" y="118" width="10" height="10" rx="5" fill="none" stroke="#e2d4b0" stroke-width="1.2"/>` +
        // 地毯（右下）
        `<path d="M158 168 L262 162 L276 190 L150 190Z" fill="#3a2a26" stroke="#6b4f43" stroke-width="1.2"/>
        <path d="M170 172 L256 168 L264 184 L164 184Z" fill="none" stroke="#8a6a56" stroke-width="1"/>` +
        // 五金架（右）
        `<g stroke="#4e646d" fill="none" stroke-width="1.5"><rect x="256" y="52" width="46" height="76"/>
        <line x1="256" y1="80" x2="302" y2="80"/><line x1="256" y1="106" x2="302" y2="106"/></g>
        <g fill="#1c272d" stroke="#5b7079" stroke-width="1">
          <rect x="261" y="60" width="9" height="19"/><rect x="274" y="63" width="8" height="16"/>
          <rect x="287" y="58" width="10" height="21"/>
          <rect x="263" y="88" width="11" height="17"/><rect x="280" y="90" width="9" height="15"/>
        </g>
        <path d="M290 112 q7 -4 9 4 l-3 10 h-6Z" fill="#c8a24a"/>` +
        // 月曆
        `<rect x="136" y="32" width="28" height="40" fill="#e6dcc4" opacity=".82"/>
        <rect x="136" y="32" width="28" height="9" fill="#8a3b34"/>
        <g stroke="#4c4438" stroke-width=".7" opacity=".8">
          <line x1="139" y1="48" x2="161" y2="48"/><line x1="139" y1="56" x2="161" y2="56"/>
          <line x1="139" y1="64" x2="161" y2="64"/>
        </g>
        <circle cx="157" cy="64" r="4.6" fill="none" stroke="#d8433a" stroke-width="1.6"/>` +
        // 老照片
        `<rect x="202" y="28" width="32" height="40" fill="#1a242a" stroke="#a08248" stroke-width="2"/>
        <rect x="207" y="33" width="22" height="30" fill="#2b3841"/>
        <g fill="#6f838c"><circle cx="214" cy="44" r="3.4"/><circle cx="223" cy="44" r="3.4"/>
        <path d="M209 60 q5 -9 10 0Z"/><path d="M218 60 q5 -9 10 0Z"/></g>`
    ),

  /* ---------- 暗房：安全燈、曬圖線、放大機 ---------- */
  darkroom: () =>
    frame(
      `<circle cx="36" cy="26" r="60" fill="url(#safelight)"/>` +
        seams([48], "#33191d") +
        floor(152, "#0b0608") +
        // 安全燈
        `<path d="M24 12 h26 l7 14 h-40Z" fill="#2b1215" stroke="#8a3a36" stroke-width="1.2"/>
        <circle cx="37" cy="30" r="6" fill="#d8433a"/>
        <line x1="37" y1="0" x2="37" y2="12" stroke="#4a3234" stroke-width="1.5"/>` +
        // 曬圖線＋底片
        `<path d="M62 44 Q152 72 258 48" fill="none" stroke="#5a4044" stroke-width="1.2"/>
        <g fill="#150b0d" stroke="#7b565a" stroke-width="1">
          <rect x="72" y="52" width="20" height="30"/><rect x="104" y="58" width="20" height="30"/>
          <rect x="136" y="62" width="20" height="30"/>
        </g>
        <g fill="#3a2226">
          <rect x="75" y="57" width="14" height="9"/><rect x="107" y="63" width="14" height="9"/>
          <rect x="139" y="67" width="14" height="9"/>
        </g>
        <g stroke="#c98d84" stroke-width="1.2">
          <line x1="78" y1="48" x2="83" y2="53"/><line x1="110" y1="54" x2="115" y2="59"/>
          <line x1="142" y1="58" x2="147" y2="63"/>
        </g>` +
        // 放大機
        `<rect x="112" y="146" width="72" height="6" fill="#241417" stroke="#5c383c"/>
        <line x1="147" y1="96" x2="147" y2="146" stroke="#6a4247" stroke-width="3"/>
        <path d="M130 96 h34 l6 12 h-46Z" fill="#2c181c" stroke="#8a5a58" stroke-width="1.2"/>
        <rect x="136" y="108" width="22" height="8" fill="#120a0c" stroke="#8a5a58"/>
        <path d="M141 116 L153 116 L162 142 L132 142Z" fill="#d8433a" opacity=".12"/>
        <rect x="126" y="139" width="42" height="7" fill="#1b1013" stroke="#5c383c"/>` +
        // 顯影槽（左）
        `<g fill="#1a0f12" stroke="#6a4247" stroke-width="1.2">
          <rect x="20" y="128" width="30" height="16" rx="2"/>
          <rect x="36" y="146" width="30" height="16" rx="2"/>
          <rect x="16" y="150" width="26" height="14" rx="2"/>
        </g>
        <rect x="40" y="150" width="22" height="8" fill="#3d1f22"/>` +
        // 廢料箱
        `<path d="M192 158 h44 l-5 26 h-34Z" fill="#1c1114" stroke="#6a4247" stroke-width="1.4"/>
        <g fill="#c8a24a" opacity=".75"><circle cx="206" cy="166" r="3.4"/><circle cx="216" cy="170" r="2.4"/>
        <rect x="222" y="164" width="7" height="4"/></g>
        <g stroke="#9aa7ad" stroke-width="1" opacity=".5"><line x1="198" y1="172" x2="206" y2="178"/></g>` +
        // 藥品櫃（右上）
        `<rect x="262" y="54" width="42" height="68" fill="#1a0f12" stroke="#6a4247" stroke-width="1.5"/>
        <line x1="262" y1="88" x2="304" y2="88" stroke="#6a4247"/>
        <g fill="#2f1c20" stroke="#8a5a58" stroke-width="1">
          <rect x="268" y="62" width="8" height="22"/><rect x="280" y="66" width="8" height="18"/>
          <rect x="292" y="60" width="8" height="24"/>
        </g>
        <rect x="270" y="94" width="26" height="6" rx="2" fill="#7a5a36"/>` +
        // 鐘室鐵門（右下）
        `<rect x="284" y="124" width="34" height="66" fill="#0e0a0c" stroke="#6a4247" stroke-width="1.5"/>
        <g stroke="#4a2e32" stroke-width="2">
          <line x1="286" y1="136" x2="316" y2="136"/><line x1="286" y1="150" x2="316" y2="150"/>
          <line x1="286" y1="164" x2="316" y2="164"/><line x1="286" y1="178" x2="316" y2="178"/>
        </g>
        <rect x="277" y="150" width="10" height="10" fill="#c8a24a"/>
        <circle cx="282" cy="155" r="2.6" fill="#3a2a10"/>`,
      "url(#redwall)"
    ),

  /* ---------- 鐘室：整面機芯、擺錘、密碼鐵閘 ---------- */
  belfry: () =>
    frame(
      seams([40, 96], "#22322a") +
        `<ellipse cx="140" cy="90" rx="110" ry="70" fill="url(#lamp)" opacity=".7"/>` +
        floor(158, "#080d0b") +
        // 機芯
        gear(128, 80, 34, 14, "#c8a24a") +
        gear(176, 108, 20, 10, "#a8863c") +
        gear(96, 122, 15, 8, "#8f7333") +
        `<circle cx="128" cy="80" r="5" fill="#e0c078"/>` +
        `<rect x="60" y="36" width="150" height="4" fill="#2e3f37"/>` +
        // 擺錘
        `<line x1="128" y1="112" x2="128" y2="150" stroke="#a8863c" stroke-width="2.5"/>
        <circle cx="128" cy="158" r="11" fill="#c8a24a" stroke="#e0c078" stroke-width="1.5"/>
        <circle cx="128" cy="158" r="4" fill="#6d5522"/>` +
        // 校時盤
        `<circle cx="218" cy="68" r="24" fill="#152019" stroke="#c8a24a" stroke-width="2"/>
        <circle cx="218" cy="68" r="17" fill="none" stroke="#6d7f74" stroke-width="1"/>
        <g stroke="#e0c078" stroke-width="1.6">
          <line x1="218" y1="68" x2="218" y2="54"/><line x1="218" y1="68" x2="228" y2="74"/>
        </g>
        <g fill="#7d9086">${Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return `<circle cx="${(218 + Math.cos(a) * 21).toFixed(1)}" cy="${(68 + Math.sin(a) * 21).toFixed(1)}" r="1.1"/>`;
        }).join("")}</g>
        <rect x="204" y="94" width="28" height="9" rx="1" fill="#8a6f31" stroke="#e0c078" stroke-width=".8"/>` +
        // 銅鐘
        `<line x1="51" y1="10" x2="51" y2="24" stroke="#3f5449" stroke-width="1.5"/>
        <path d="M36 56 q0 -32 15 -32 q15 0 15 32Z" fill="#a8863c" stroke="#e0c078" stroke-width="1.2"/>
        <rect x="34" y="56" width="34" height="4" rx="2" fill="#c8a24a"/>
        <circle cx="51" cy="64" r="3.4" fill="#8f7333"/>` +
        // 通風閘
        `<rect x="252" y="14" width="48" height="44" fill="#0c1310" stroke="#4e6459" stroke-width="1.5"/>
        <g stroke="#33463c" stroke-width="3">
          <line x1="254" y1="22" x2="298" y2="22"/><line x1="254" y1="30" x2="298" y2="30"/>
          <line x1="254" y1="38" x2="298" y2="38"/><line x1="254" y1="46" x2="298" y2="46"/>
        </g>
        <path d="M252 14 L232 44" stroke="#7d9086" stroke-width="1.2" fill="none"/>` +
        // 密碼鐵閘
        `<rect x="248" y="102" width="56" height="86" fill="#101a15" stroke="#4e6459" stroke-width="1.5"/>
        <g stroke="#2b3b33" stroke-width="2">
          <line x1="250" y1="116" x2="302" y2="116"/><line x1="250" y1="132" x2="302" y2="132"/>
          <line x1="250" y1="170" x2="302" y2="170"/>
        </g>
        <rect x="258" y="138" width="36" height="26" rx="3" fill="#1c2b23" stroke="#c8a24a" stroke-width="1.4"/>
        <g fill="#e0c078">
          <rect x="263" y="143" width="5" height="4"/><rect x="272" y="143" width="5" height="4"/>
          <rect x="281" y="143" width="5" height="4"/>
          <rect x="263" y="151" width="5" height="4"/><rect x="272" y="151" width="5" height="4"/>
          <rect x="281" y="151" width="5" height="4"/>
        </g>
        <rect x="256" y="128" width="40" height="7" rx="1" fill="#0a120e" stroke="#6d7f74" stroke-width=".8"/>`,
      "url(#brasswall)"
    ),

  /* ---------- 梯井：水泥井道、門縫的街燈 ---------- */
  stair: () =>
    frame(
      seams([36, 74, 112, 150]) +
        floor(176, "#060a0d") +
        // 井道收窄
        `<path d="M0 0 L52 0 L84 200 L0 200Z" fill="#0c141a"/>
        <path d="M320 0 L266 0 L238 200 L320 200Z" fill="#0c141a"/>` +
        // 鐵梯
        `<g stroke="#4e646d" stroke-width="2.5">
          <line x1="118" y1="10" x2="112" y2="190"/><line x1="150" y1="10" x2="156" y2="190"/>
        </g>
        <g stroke="#3d5058" stroke-width="2">
          ${[26, 54, 82, 110, 138, 166]
            .map((y) => `<line x1="${117 - (y - 100) * 0.03}" y1="${y}" x2="${151 + (y - 100) * 0.03}" y2="${y}"/>`)
            .join("")}
        </g>` +
        // 公告板
        `<rect x="56" y="52" width="42" height="50" fill="#161f26" stroke="#4e646d" stroke-width="1.5"/>
        <rect x="60" y="56" width="34" height="42" fill="#cbbf9f" opacity=".68"/>
        <g stroke="#4b463a" stroke-width="1" opacity=".85">
          <line x1="64" y1="66" x2="90" y2="66"/><line x1="64" y1="73" x2="90" y2="73"/>
          <line x1="64" y1="80" x2="84" y2="80"/><line x1="64" y1="90" x2="88" y2="90"/>
        </g>` +
        // 配電箱
        `<rect x="56" y="118" width="34" height="46" fill="#111a20" stroke="#4e646d" stroke-width="1.5"/>
        <rect x="61" y="124" width="24" height="24" fill="#0a1014" stroke="#33454e"/>
        <rect x="69" y="130" width="8" height="14" rx="2" fill="#8b9aa2"/>
        <rect x="69" y="138" width="8" height="6" rx="2" fill="#d8433a"/>
        <circle cx="87" cy="155" r="2.4" fill="#c8a24a"/>` +
        // 逃生鐵門
        `<rect x="176" y="52" width="84" height="124" fill="#131d24" stroke="#5b7079" stroke-width="2"/>
        <g stroke="#2c3d45" stroke-width="2">
          <line x1="178" y1="80" x2="258" y2="80"/><line x1="178" y1="146" x2="258" y2="146"/>
        </g>
        <rect x="186" y="60" width="30" height="14" rx="2" fill="#0d151a" stroke="#3d5058"/>
        <rect x="228" y="106" width="22" height="8" rx="3" fill="#8b9aa2"/>
        <rect x="234" y="118" width="10" height="14" rx="2" fill="#0a1014" stroke="#c8a24a" stroke-width="1.2"/>
        <rect x="176" y="52" width="9" height="124" fill="url(#doorlight)"/>
        <path d="M176 52 L185 52 L206 176 L176 176Z" fill="#ffe9b0" opacity=".07"/>
        <g fill="#c8a24a" opacity=".7">
          <circle cx="181" cy="66" r="1.4"/><circle cx="181" cy="112" r="1.4"/><circle cx="181" cy="160" r="1.4"/>
        </g>`
    ),
};

export function roomArt(roomId) {
  return (ART[roomId] ?? ART.workshop)();
}
