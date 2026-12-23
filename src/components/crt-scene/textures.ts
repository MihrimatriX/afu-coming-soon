import * as THREE from "three";
import { buildKeys, KB_W } from "./keyboard-layout";

// Sahnedeki bütün yüzeyler kod ile üretilir: harici resim/model dosyası yok.

type C2 = CanvasRenderingContext2D;

const make = (w: number, h: number): [HTMLCanvasElement, C2] => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
};

// Tekrarlanabilir rastgelelik: sahne her açılışta aynı görünsün
const rand = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const toTex = (
  c: HTMLCanvasElement,
  o: { color?: boolean; repeat?: [number, number] } = {},
) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.color === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 16;
  if (o.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...o.repeat);
  }
  return t;
};

const HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
const MONO = '"Courier New", Consolas, monospace';

const roundRect = (
  x: C2,
  px: number,
  py: number,
  w: number,
  h: number,
  r: number,
) => {
  x.beginPath();
  x.roundRect(px, py, w, h, r);
};

/* ---------- Ahşap: 4 tahta, uzun damarlar, gözenekler, çizikler, kahve halkası ---------- */
// Tabla 3.4 × 1.05 m: her iki yönde ~1200 piksel/m. Pürüz dokusu parlaklık (roughness) haritası da olur.
export const woodMaps = () => {
  const W = 4096;
  const H = 1280;
  const PLANKS = 4;
  const PH = H / PLANKS;
  const r = rand(7);
  const [c, x] = make(W, H);
  const [g, gx] = make(W, H);
  gx.fillStyle = "#8c8c8c";
  gx.fillRect(0, 0, W, H);

  for (let p = 0; p < PLANKS; p++) {
    const y0 = p * PH;
    const tone = 0.8 + r() * 0.4;
    x.fillStyle = `rgb(${Math.round(96 * tone)},${Math.round(62 * tone)},${Math.round(38 * tone)})`;
    x.fillRect(0, y0, W, PH);

    for (let i = 0; i < 340; i++) {
      const dark = r() < 0.7;
      const a = 0.05 + r() * 0.2;
      const th = 0.6 + r() * r() * 4.2;
      let y = y0 + r() * PH;
      const pts: [number, number][] = [];
      for (let px = 0; px <= W; px += 64) {
        y += (r() - 0.5) * 1.4;
        pts.push([px, y + Math.sin(px * 0.003 + p * 2) * 4]);
      }
      const draw = (ctx: C2, style: string) => {
        ctx.strokeStyle = style;
        ctx.lineWidth = th;
        ctx.beginPath();
        pts.forEach(([px, py], k) =>
          k ? ctx.lineTo(px, py) : ctx.moveTo(px, py),
        );
        ctx.stroke();
      };
      draw(x, dark ? `rgba(28,14,6,${a})` : `rgba(176,124,78,${a * 0.7})`);
      draw(
        gx,
        dark ? `rgba(0,0,0,${a * 1.4})` : `rgba(255,255,255,${a * 0.5})`,
      );
    }

    // tahta birleşimi: koyu çizgi + altında ince ışık
    x.fillStyle = "rgba(10,5,2,.85)";
    x.fillRect(0, y0, W, 2.5);
    x.fillStyle = "rgba(255,220,180,.10)";
    x.fillRect(0, y0 + 2.5, W, 1.5);
    gx.fillStyle = "rgba(0,0,0,.9)";
    gx.fillRect(0, y0, W, 3);
  }

  // gözenekler: damar boyunca kısa, koyu kesikler
  for (let i = 0; i < 16000; i++) {
    const px = r() * W;
    const py = r() * H;
    const len = 4 + r() * 22;
    const a = 0.12 + r() * 0.3;
    x.fillStyle = `rgba(18,8,3,${a})`;
    x.fillRect(px, py, len, 1.1);
    gx.fillStyle = `rgba(0,0,0,${a})`;
    gx.fillRect(px, py, len, 1.3);
  }

  // iki budak
  for (const [kx, ky] of [
    [W * 0.355, H * 0.56],
    [W * 0.655, H * 0.8],
  ]) {
    for (let k = 9; k > 0; k--) {
      x.strokeStyle = `rgba(30,14,6,${0.12 + (9 - k) * 0.05})`;
      x.lineWidth = 2.4;
      x.beginPath();
      x.ellipse(kx, ky, k * 8, k * 3.6, 0.04 * k, 0, Math.PI * 2);
      x.stroke();
    }
  }

  // yılların çizikleri: cilada ince, açık renkli izler
  for (let i = 0; i < 90; i++) {
    const px = W * (0.28 + r() * 0.44);
    const py = r() * H;
    const dir = (r() - 0.5) * 1.6 + (r() < 0.5 ? 0 : Math.PI);
    const len = 20 + r() * r() * 170;
    const a = 0.05 + r() * 0.13;
    for (const [ctx, style] of [
      [x, `rgba(214,170,126,${a})`],
      [gx, `rgba(255,255,255,${a * 2.4})`],
    ] as const) {
      ctx.strokeStyle = style;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(
        px + Math.cos(dir) * len * 0.5,
        py + Math.sin(dir) * len * 0.5 + 3,
        px + Math.cos(dir) * len,
        py + Math.sin(dir) * len,
      );
      ctx.stroke();
    }
  }

  // kupadan kalan iki kahve halkası: [x, z] masa koordinatı (m)
  for (const [mx, mz, a, from, sweep] of [
    [-0.405, -0.055, 0.5, 0.6, 5.4],
    [-0.352, -0.012, 0.26, 2.2, 3.4],
  ]) {
    const cx = ((mx + 1.7) / 3.4) * W;
    const cy = ((mz + 0.7) / 1.05) * H;
    for (let k = 0; k < 7; k++) {
      x.strokeStyle = `rgba(14,6,2,${a * (k === 0 ? 1 : 0.35)})`;
      x.lineWidth = k === 0 ? 2.2 : 1 + r() * 3;
      x.beginPath();
      x.arc(
        cx + (r() - 0.5) * 2,
        cy + (r() - 0.5) * 2,
        42 - k * 0.7,
        from + r() * 0.5,
        from + sweep - r() * 0.6,
      );
      x.stroke();
    }
  }
  return { map: toTex(c), bump: toTex(g, { color: false }) };
};

/* ---------- Duvar kağıdı ---------- */
export const wallpaperMap = () => {
  const S = 1024;
  const P = 128;
  const r = rand(11);
  const [c, x] = make(S, S);
  for (let i = 0; i < S / P; i++) {
    x.fillStyle = "#1d2720";
    x.fillRect(i * P, 0, P, S);
    x.fillStyle = "#243128";
    x.fillRect(i * P + P * 0.14, 0, P * 0.72, S);
    x.fillStyle = "rgba(255,255,255,.06)";
    x.fillRect(i * P + P * 0.14, 0, 2, S);
    x.fillStyle = "rgba(0,0,0,.35)";
    x.fillRect(i * P + P * 0.86 - 2, 0, 2, S);
  }
  // şeritlerin ortasında lale motifi: üç taç yaprak, ince sap, iki yanda kıvrım; aralarda küçük elmaslar.
  // j = -1: yarım kaydırılmış sütunların üst kenardan taşan motifi (doku dikişsiz tekrarlansın)
  for (let i = 0; i < S / P; i++) {
    for (let j = -1; j < S / P; j++) {
      x.save();
      x.translate(i * P + P / 2, j * P + (i % 2 ? P : P / 2));
      x.fillStyle = x.strokeStyle = "rgba(196,216,196,.13)";
      // orta yaprak: damla
      x.beginPath();
      x.moveTo(0, -44);
      x.bezierCurveTo(10, -30, 11, -12, 0, -4);
      x.bezierCurveTo(-11, -12, -10, -30, 0, -44);
      x.fill();
      for (const s of [-1, 1]) {
        // yan yapraklar: dipte birleşir, ucu dışa kıvrılır
        x.beginPath();
        x.moveTo(0, 2);
        x.bezierCurveTo(s * 12, 0, s * 19, -14, s * 15, -38);
        x.bezierCurveTo(s * 28, -20, s * 24, 6, 0, 8);
        x.fill();
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(0, 34);
        x.bezierCurveTo(s * 16, 32, s * 30, 22, s * 27, 12);
        x.bezierCurveTo(s * 24, 5, s * 14, 11, s * 19, 17);
        x.stroke();
      }
      x.fillRect(-1, 8, 2, 34);
      x.fillStyle = "rgba(196,216,196,.17)";
      x.beginPath();
      x.moveTo(0, 46);
      x.lineTo(5, 54);
      x.lineTo(0, 62);
      x.lineTo(-5, 54);
      x.fill();
      x.restore();
    }
  }
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},${r() * 0.04})`;
    x.fillRect(r() * S, r() * S, 2, 2);
  }
  return toTex(c, { repeat: [7, 3] });
};

/* ---------- Plastik gren: küçük yüzey pürüzü (bump) ---------- */
export const grainBump = () => {
  const [c, x] = make(256, 256);
  const r = rand(3);
  const img = x.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const v = 110 + r() * 60;
    img.data.set([v, v, v, 255], i * 4);
  }
  x.putImageData(img, 0, 0);
  return toTex(c, { color: false, repeat: [6, 6] });
};

/* ---------- Bez cilt dokusu (bump): kitap kapakları için dokuma ---------- */
export const clothBump = () => {
  const S = 128;
  const [c, x] = make(S, S);
  const r = rand(23);
  x.fillStyle = "#606060";
  x.fillRect(0, 0, S, S);
  for (let i = 0; i < S / 4; i++)
    for (let j = 0; j < S / 4; j++) {
      const v = 130 + Math.floor(r() * 90);
      x.fillStyle = `rgb(${v},${v},${v})`;
      // atkı ve çözgü sırayla üste çıkar
      if ((i + j) % 2) x.fillRect(i * 4, j * 4 + 0.5, 4, 3);
      else x.fillRect(i * 4 + 0.5, j * 4, 3, 4);
    }
  return toTex(c, { color: false, repeat: [14, 10] });
};

/* ---------- Kumaş mouse pad ---------- */
export const padMap = () => {
  const [c, x] = make(640, 520);
  const r = rand(5);
  const g = x.createLinearGradient(0, 0, 640, 520);
  g.addColorStop(0, "#31558a");
  g.addColorStop(1, "#1b3358");
  x.fillStyle = g;
  x.fillRect(0, 0, 640, 520);
  for (let i = 0; i < 26000; i++) {
    x.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},${r() * 0.12})`;
    x.fillRect(r() * 640, r() * 520, 1.5, 1.5);
  }
  x.setLineDash([9, 7]);
  x.strokeStyle = "rgba(232,224,196,.55)";
  x.lineWidth = 3;
  roundRect(x, 20, 20, 600, 480, 14);
  x.stroke();
  x.setLineDash([]);
  x.fillStyle = "rgba(232,224,196,.88)";
  x.textAlign = "center";
  x.font = "800 96px Arial Black, Arial, sans-serif";
  x.fillText("AFU", 320, 285);
  x.font = `700 22px ${MONO}`;
  x.letterSpacing = "12px";
  x.fillText("COMPUTING", 326, 335);
  return toTex(c);
};

/* ---------- Defter (üstten görünüm) ---------- */
export const notepadTop = () => {
  const W = 560;
  const H = 760;
  const [c, x] = make(W, H);
  x.fillStyle = "#f3ecd4";
  x.fillRect(0, 0, W, H);
  // üst bağ şeridi
  const hg = x.createLinearGradient(0, 0, 0, 56);
  hg.addColorStop(0, "#c2443a");
  hg.addColorStop(1, "#8e2a22");
  x.fillStyle = hg;
  x.fillRect(0, 0, W, 56);
  x.fillStyle = "rgba(255,255,255,.35)";
  x.fillRect(0, 0, W, 3);
  // çizgiler ve kenar boşluğu
  x.strokeStyle = "rgba(62,92,196,.38)";
  x.lineWidth = 2;
  for (let y = 116; y < H; y += 44) {
    x.beginPath();
    x.moveTo(0, y);
    x.lineTo(W, y);
    x.stroke();
  }
  x.strokeStyle = "rgba(204,54,54,.55)";
  x.beginPath();
  x.moveTo(86, 56);
  x.lineTo(86, H);
  x.stroke();
  // el yazısı
  x.fillStyle = "#26386b";
  x.font = `700 54px ${HAND}`;
  x.fillText("yakında!", 104, 108);
  x.font = `400 32px ${HAND}`;
  [
    "yeni site geliyor",
    "✓ tasarım",
    "✓ 3D masa",
    "✓ floresan cızırtısı",
    "☐ içerik",
    "☐ blog",
  ].forEach((t, i) => x.fillText(t, 104, 152 + i * 44));
  // kahve halkası
  for (const [rr, a] of [
    [58, 0.34],
    [54, 0.18],
  ] as const) {
    x.strokeStyle = `rgba(96,54,22,${a})`;
    x.lineWidth = 5;
    x.beginPath();
    x.arc(400, 560, rr, 0.3, Math.PI * 1.85);
    x.stroke();
  }
  return toTex(c);
};

/* ---------- Disket yüzü ---------- */
export const floppyFace = (o: {
  body: [string, string];
  stripe: string;
  title: string;
  sub: string;
}) => {
  const S = 512;
  const [c, x] = make(S, S);
  x.beginPath();
  x.moveTo(30, 0);
  x.lineTo(S - 80, 0);
  x.lineTo(S, 80);
  x.lineTo(S, S - 30);
  x.quadraticCurveTo(S, S, S - 30, S);
  x.lineTo(30, S);
  x.quadraticCurveTo(0, S, 0, S - 30);
  x.lineTo(0, 30);
  x.quadraticCurveTo(0, 0, 30, 0);
  x.closePath();
  const g = x.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, o.body[0]);
  g.addColorStop(1, o.body[1]);
  x.fillStyle = g;
  x.fill();
  // metal kapak
  const m = x.createLinearGradient(120, 0, 380, 0);
  m.addColorStop(0, "#9ba1a8");
  m.addColorStop(0.35, "#f0f2f4");
  m.addColorStop(0.65, "#c4c8cd");
  m.addColorStop(1, "#858b92");
  x.fillStyle = m;
  x.fillRect(122, 0, 268, 176);
  x.fillStyle = "#24272b";
  x.fillRect(300, 26, 56, 124);
  x.strokeStyle = "rgba(255,255,255,.4)";
  x.lineWidth = 2;
  x.strokeRect(300, 26, 56, 124);
  // etiket
  x.fillStyle = "#f4edd6";
  roundRect(x, 46, 226, 420, 256, 10);
  x.fill();
  x.fillStyle = o.stripe;
  x.fillRect(46, 226, 420, 46);
  x.fillStyle = "#fff";
  x.font = `700 26px Arial, sans-serif`;
  x.textAlign = "center";
  x.letterSpacing = "6px";
  x.fillText(o.sub, 256, 259);
  x.letterSpacing = "0px";
  x.strokeStyle = "rgba(62,92,196,.35)";
  x.lineWidth = 2;
  for (const y of [350, 398, 446]) {
    x.beginPath();
    x.moveTo(66, y);
    x.lineTo(446, y);
    x.stroke();
  }
  x.fillStyle = "#1d3aa8";
  x.textAlign = "left";
  x.font = `700 62px ${HAND}`;
  x.fillText(o.title, 74, 340);
  // yazma koruma çentiği
  x.fillStyle = "#0b0b0d";
  x.fillRect(S - 70, S - 64, 34, 34);
  x.fillStyle = "rgba(255,255,255,.07)";
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(360, 0);
  x.lineTo(0, 360);
  x.fill();
  return toTex(c);
};

/* ---------- Kaset yüzü ---------- */
export const cassetteFace = () => {
  const W = 800;
  const H = 512;
  const [c, x] = make(W, H);
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#2c2c31");
  bg.addColorStop(1, "#15151a");
  x.fillStyle = bg;
  roundRect(x, 0, 0, W, H, 34);
  x.fill();
  // etiket
  x.fillStyle = "#efe6cc";
  roundRect(x, 56, 40, 688, 232, 12);
  x.fill();
  x.fillStyle = "#c0392b";
  x.fillRect(56, 40, 688, 36);
  x.fillStyle = "#e08e2b";
  x.fillRect(56, 76, 688, 14);
  x.strokeStyle = "rgba(62,92,196,.3)";
  x.lineWidth = 2;
  for (const y of [168, 214, 258]) {
    x.beginPath();
    x.moveTo(76, y);
    x.lineTo(724, y);
    x.stroke();
  }
  x.fillStyle = "#1c2d78";
  x.font = `700 86px ${HAND}`;
  x.fillText("MIX '87", 84, 176);
  x.font = `700 26px ${MONO}`;
  x.fillStyle = "#7a1f18";
  x.fillText("SIDE A", 596, 68);
  // pencere + makaralar
  x.fillStyle = "#08080a";
  roundRect(x, 206, 286, 388, 96, 12);
  x.fill();
  for (const cx of [292, 508]) {
    x.fillStyle = "#3b2a20";
    x.beginPath();
    x.arc(cx, 334, 40, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#e9e5d8";
    x.beginPath();
    x.arc(cx, 334, 24, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#222";
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      x.fillRect(cx + Math.cos(a) * 15 - 3, 334 + Math.sin(a) * 15 - 3, 6, 6);
    }
  }
  x.strokeStyle = "#4a3a2c";
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(332, 372);
  x.lineTo(468, 372);
  x.stroke();
  // alt mekanizma
  x.fillStyle = "#0e0e11";
  x.beginPath();
  x.moveTo(170, 420);
  x.lineTo(630, 420);
  x.lineTo(590, 494);
  x.lineTo(210, 494);
  x.closePath();
  x.fill();
  x.fillStyle = "#3a3a42";
  for (const cx of [262, 538]) {
    x.beginPath();
    x.arc(cx, 458, 15, 0, Math.PI * 2);
    x.fill();
  }
  // vidalar
  for (const [sx, sy] of [
    [30, 30],
    [W - 30, 30],
    [30, H - 30],
    [W - 30, H - 30],
  ]) {
    x.fillStyle = "#565660";
    x.beginPath();
    x.arc(sx, sy, 11, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#1a1a1e";
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(sx - 6, sy);
    x.lineTo(sx + 6, sy);
    x.stroke();
  }
  return toTex(c);
};

/* ---------- Kitap sırtı (altın yazı) ve kapak ---------- */
export const spineText = (title: string) => {
  const [c, x] = make(1024, 160);
  x.textAlign = "center";
  x.textBaseline = "middle";
  // uzun adlar iki uçtaki süslere taşmasın: 740 piksele sığana kadar küçült
  let px = 62;
  do {
    x.font = `700 ${px}px Georgia, 'Times New Roman', serif`;
    x.letterSpacing = `${px / 10}px`;
  } while (x.measureText(title).width > 740 && --px > 30);
  x.fillStyle = "rgba(0,0,0,.55)";
  x.fillText(title, 514, 84);
  x.fillStyle = "#d9b866";
  x.fillText(title, 512, 80);
  for (const ox of [96, 928]) {
    x.fillRect(ox - 26, 20, 3, 120);
    x.fillRect(ox + 22, 20, 3, 120);
    // iki çizginin arasında küçük elmas süs
    x.beginPath();
    x.moveTo(ox, 64);
    x.lineTo(ox + 9, 80);
    x.lineTo(ox, 96);
    x.lineTo(ox - 9, 80);
    x.fill();
  }
  // yaldız yer yer dökülmüş
  const r = rand(title.length * 31);
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) {
    x.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.6})`;
    x.fillRect(r() * 1024, r() * 160, 1 + r() * 3, 1 + r() * 2);
  }
  return toTex(c);
};

export const bookCover = (title: string) => {
  const [c, x] = make(512, 380);
  x.strokeStyle = "#3d2a12";
  x.globalAlpha = 0.8;
  x.lineWidth = 5;
  x.strokeRect(34, 34, 444, 312);
  x.lineWidth = 2;
  x.strokeRect(48, 48, 416, 284);
  x.fillStyle = "#3d2a12";
  x.textAlign = "center";
  x.font = "700 62px Georgia, serif";
  x.letterSpacing = "8px";
  x.fillText(title, 256, 200);
  x.fillRect(146, 224, 220, 4);
  return toTex(c);
};

/* ---------- Duvar takvimi ---------- */
export const calendarTexture = () => {
  const [c, x] = make(512, 660);
  x.fillStyle = "#ece3cb";
  x.fillRect(0, 0, 512, 660);
  const hg = x.createLinearGradient(0, 0, 0, 96);
  hg.addColorStop(0, "#b23a30");
  hg.addColorStop(1, "#8a2820");
  x.fillStyle = hg;
  x.fillRect(0, 0, 512, 96);
  x.fillStyle = "#f3e9d2";
  x.textAlign = "center";
  x.font = `700 46px ${MONO}`;
  x.letterSpacing = "8px";
  x.fillText("EKİM 1987", 260, 64);
  x.letterSpacing = "0px";
  const days = "PSÇPCCP";
  x.font = `700 28px ${MONO}`;
  x.fillStyle = "#a3322a";
  for (let i = 0; i < 7; i++) x.fillText(days[i], 46 + i * 70, 148);
  x.fillStyle = "#3a3228";
  x.font = `700 32px ${MONO}`;
  const offset = 3; // 1 Ekim 1987 perşembe
  for (let d = 1; d <= 31; d++) {
    const k = d - 1 + offset;
    const px = 46 + (k % 7) * 70;
    const py = 204 + Math.floor(k / 7) * 68;
    // pazarlar ve 29 Ekim kırmızı
    x.fillStyle = k % 7 === 6 || d === 29 ? "#b3372e" : "#3a3228";
    x.fillText(String(d), px, py);
    if (d === 1) {
      x.strokeStyle = "#c0392b";
      x.lineWidth = 4;
      x.beginPath();
      x.ellipse(px, py - 11, 26, 27, 0, 0, Math.PI * 2);
      x.stroke();
    }
  }
  x.strokeStyle = "rgba(58,50,40,.35)";
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(30, 556);
  x.lineTo(482, 556);
  x.stroke();
  x.fillStyle = "#b3372e";
  x.font = `700 20px ${MONO}`;
  x.fillText("29 EKİM CUMHURİYET BAYRAMI", 256, 588);
  x.fillStyle = "#26386b";
  x.font = `700 30px ${HAND}`;
  x.fillText("disketleri yedekle!", 256, 634);
  return toTex(c);
};

/* ---------- Marka plakası ---------- */
export const plateTexture = (text: string) => {
  const [c, x] = make(384, 96);
  const g = x.createLinearGradient(0, 0, 0, 96);
  g.addColorStop(0, "#3d3a34");
  g.addColorStop(1, "#1b1917");
  x.fillStyle = g;
  roundRect(x, 0, 0, 384, 96, 10);
  x.fill();
  x.fillStyle = "#e6dfcc";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `700 42px ${MONO}`;
  x.letterSpacing = "12px";
  x.fillText(text, 198, 50);
  return toTex(c);
};

/* ---------- Priz şeridi (üstten) ---------- */
export const stripTop = () => {
  const W = 680;
  const H = 160;
  const [c, x] = make(W, H);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#efe9d8");
  g.addColorStop(1, "#d6cfba");
  x.fillStyle = g;
  roundRect(x, 0, 0, W, H, 22);
  x.fill();
  for (const sx of [54, 194, 334]) {
    x.fillStyle = "#e3dcc8";
    roundRect(x, sx, 26, 110, 108, 14);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,.3)";
    x.lineWidth = 2;
    x.stroke();
    x.fillStyle = "#26262a";
    roundRect(x, sx + 24, 44, 14, 36, 3);
    x.fill();
    roundRect(x, sx + 72, 44, 14, 36, 3);
    x.fill();
    x.beginPath();
    x.arc(sx + 55, 108, 9, 0, Math.PI * 2);
    x.fill();
  }
  x.fillStyle = "#b8b09a";
  roundRect(x, 500, 30, 100, 100, 12);
  x.fill();
  x.fillStyle = "#e11d1d";
  roundRect(x, 512, 42, 76, 76, 8);
  x.fill();
  x.fillStyle = "rgba(255,255,255,.35)";
  x.fillRect(512, 42, 76, 14);
  x.fillStyle = "#5f5848";
  x.font = `700 15px ${MONO}`;
  x.textAlign = "center";
  x.fillText("10A · 250V", 552, 150);
  return toTex(c);
};

/* ---------- Klavye tuşları: renk + yazı tek dokuda; keycaps.ts üstten izdüşürür ---------- */
const SHIFTED: Record<string, string> = Object.fromEntries(
  [..."`1234567890-=[]\\;',./"].map((c, i) => [c, '~!@#$%^&*()_+{}|:"<>?'[i]]),
);
// en çok basılan tuşlarda yazı silinmeye, yüzey parlamaya başlamış
const WORN = new Set([..."WASDEN"]);

export const keyFaces = () => {
  const { keys, depth } = buildKeys();
  const PX = 6826;
  const W = Math.round(KB_W * PX);
  const H = Math.round(depth * PX);
  const r = rand(17);
  const [c, x] = make(W, H);
  x.textAlign = "center";
  x.textBaseline = "middle";
  for (const k of keys) {
    const [cx, cy, w, h] = [
      (k.x + KB_W / 2) * PX,
      k.z * PX,
      k.w * PX,
      k.d * PX,
    ];
    // her tuş biraz farklı sararmış; kenarlarda hafif kir
    const tone = 0.95 + r() * 0.05;
    const [cr, cg, cb] = k.dark ? [141, 135, 121] : [235, 228, 207];
    const col = (m: number) =>
      `rgb(${Math.round(cr * m)},${Math.round(cg * m)},${Math.round(cb * m * (0.96 + tone * 0.04))})`;
    x.fillStyle = col(tone * 0.93);
    x.fillRect(cx - w / 2, cy - h / 2, w, h);
    x.fillStyle = col(tone);
    x.shadowColor = col(tone);
    x.shadowBlur = 12;
    roundRect(x, cx - w / 2 + 20, cy - h / 2 + 20, w - 40, h - 40, 16);
    x.fill();
    x.shadowBlur = 0;
    if (!k.label) continue;

    const ink = WORN.has(k.label) ? 0.6 : 0.92;
    x.fillStyle = k.dark ? `rgba(240,236,224,${ink})` : `rgba(52,46,37,${ink})`;
    const font = (m: number) =>
      (x.font = `700 ${Math.round(m * PX)}px Arial, sans-serif`);
    const up = SHIFTED[k.label];
    if (up) {
      font(0.0052);
      x.fillText(up, cx, cy - 0.0034 * PX);
      x.fillText(k.label, cx, cy + 0.0034 * PX);
    } else {
      font(k.label.length > 1 ? 0.0044 : 0.0074);
      x.fillText(k.label, cx, cy + 2);
    }
    // F ve J'deki kabartma çizgi
    if (k.label === "F" || k.label === "J") {
      x.fillStyle = "rgba(255,255,255,.7)";
      x.fillRect(cx - 17, cy + 34, 34, 3);
      x.fillStyle = "rgba(60,52,40,.65)";
      x.fillRect(cx - 17, cy + 37, 34, 3);
    }
  }
  return toTex(c);
};

/* ---------- Klavyenin ön kenarı: marka ve ışık adları ---------- */
export const keyboardPrint = () => {
  const [c, x] = make(1536, 56);
  x.textBaseline = "middle";
  x.fillStyle = "rgba(70,62,48,.85)";
  x.font = "800 34px Arial Black, Arial, sans-serif";
  x.fillText("AFU", 14, 30);
  x.font = `700 20px ${MONO}`;
  x.letterSpacing = "4px";
  x.fillText("ENHANCED KEYBOARD", 112, 31);
  x.textAlign = "right";
  x.letterSpacing = "2px";
  // ışıkların yeri props.tsx'teki LEDS ile aynı
  for (const [t, px] of [
    ["NUM", 1236],
    ["CAPS", 1360],
    ["SCRL", 1484],
  ] as const)
    x.fillText(t, px, 31);
  return toTex(c);
};

/* ---------- Monitörün düğme paneli: kademe çizgileri ve simgeler ---------- */
// Panel 118 × 36 mm; düğmeler panel merkezine göre x=-31 ve -1 mm'de, güç tuşu +36 mm'de
export const controlPrint = () => {
  const K = 8.5; // piksel/mm
  const [c, x] = make(Math.round(118 * K), Math.round(36 * K));
  x.translate(59 * K, 18 * K);
  x.strokeStyle = x.fillStyle = "rgba(48,43,33,.9)";
  x.lineCap = "round";
  for (const kx of [-31, -1]) {
    for (let l = 0; l < 5; l++) {
      const a = (l - 2) * 0.62;
      x.lineWidth = l === 2 ? 5 : 3.5;
      x.beginPath();
      x.moveTo((kx + Math.sin(a) * 13.1) * K, -Math.cos(a) * 13.1 * K);
      x.lineTo((kx + Math.sin(a) * 14.9) * K, -Math.cos(a) * 14.9 * K);
      x.stroke();
    }
  }
  x.lineWidth = 3;
  // parlaklık: güneş
  const y = 15 * K;
  x.beginPath();
  x.arc(-31 * K, y, 1 * K, 0, Math.PI * 2);
  x.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    x.beginPath();
    x.moveTo(-31 * K + Math.cos(a) * 1.5 * K, y + Math.sin(a) * 1.5 * K);
    x.lineTo(-31 * K + Math.cos(a) * 2.1 * K, y + Math.sin(a) * 2.1 * K);
    x.stroke();
  }
  // karşıtlık: yarısı dolu daire
  x.beginPath();
  x.arc(-1 * K, y, 1.8 * K, 0, Math.PI * 2);
  x.stroke();
  x.beginPath();
  x.arc(-1 * K, y, 1.8 * K, -Math.PI / 2, Math.PI / 2);
  x.fill();
  // güç
  x.lineWidth = 3.5;
  x.beginPath();
  x.arc(36 * K, 13 * K, 1.8 * K, -1.05, Math.PI + 1.05);
  x.stroke();
  x.beginPath();
  x.moveTo(36 * K, 10.6 * K);
  x.lineTo(36 * K, 12.8 * K);
  x.stroke();
  return toTex(c);
};

export const modelPrint = () => {
  const [c, x] = make(1280, 40);
  x.fillStyle = "rgba(84,76,60,.9)";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `700 25px ${MONO}`;
  x.letterSpacing = "5px";
  x.fillText('MODEL AFU-80 · 14" MONOCHROME DISPLAY · TYPE P1', 642, 21);
  return toTex(c);
};

/* ---------- Duvar saati kadranı ---------- */
export const clockFace = () => {
  const S = 768;
  const [c, x] = make(S, S);
  const g = x.createRadialGradient(S / 2, S / 2, 60, S / 2, S / 2, S / 2);
  g.addColorStop(0, "#f3ecd8");
  g.addColorStop(0.8, "#e9dfc5");
  g.addColorStop(1, "#cbbf9f");
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  x.translate(S / 2, S / 2);
  x.fillStyle = "#26221b";
  for (let i = 0; i < 60; i++) {
    x.save();
    x.rotate((i * Math.PI) / 30);
    if (i % 5) x.fillRect(-1.5, -352, 3, 16);
    else x.fillRect(-4.5, -352, 9, 30);
    x.restore();
  }
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 82px Arial, sans-serif";
  for (let h = 1; h <= 12; h++) {
    const a = (h * Math.PI) / 6;
    x.fillText(String(h), Math.sin(a) * 268, -Math.cos(a) * 268 + 4);
  }
  x.font = "800 44px Arial Black, Arial, sans-serif";
  x.fillText("AFU", 0, -132);
  x.fillStyle = "#a3322a";
  x.font = `700 24px ${MONO}`;
  x.letterSpacing = "6px";
  x.fillText("QUARTZ", 3, 130);
  return toTex(c);
};

/* ---------- Hesap makinesi: gövde baskısı ve tuş yazıları ---------- */
// Tuşların yeri (m, gövdenin merkezine göre) hem dokuda hem 3B tuşlarda kullanılır
export const CALC = { w: 0.07, d: 0.12 };
export const CALC_KEYS = ["C±%÷", "789×", "456−", "123+", "0.√="].flatMap(
  (row, r) =>
    [...row].map((label, i) => ({
      label,
      x: (i - 1.5) * 0.0152,
      z: -0.0085 + r * 0.0134,
      color:
        label === "C"
          ? "#c8452f"
          : i === 3
            ? "#d08a34"
            : r === 0
              ? "#6d6f74"
              : "#d9d4c6",
    })),
);
const CALC_PX = 7000;

export const calcFace = () => {
  const [c, x] = make(CALC.w * CALC_PX, CALC.d * CALC_PX);
  const W = c.width;
  x.fillStyle = "#26272b";
  x.fillRect(0, 0, W, c.height);
  // güneş pili: dört göz
  for (let i = 0; i < 4; i++) {
    x.fillStyle = i % 2 ? "#3a2430" : "#33202b";
    x.fillRect(W - 206 + i * 42, 34, 40, 44);
  }
  x.fillStyle = "#e6dfcc";
  x.font = "800 34px Arial Black, Arial, sans-serif";
  x.fillText("AFU", 36, 60);
  x.font = `700 17px ${MONO}`;
  x.fillText("fx-80 SOLAR", 36, 82);
  // LCD
  x.fillStyle = "#0d0e10";
  roundRect(x, 26, 100, W - 52, 142, 12);
  x.fill();
  const g = x.createLinearGradient(0, 112, 0, 230);
  g.addColorStop(0, "#93a287");
  g.addColorStop(1, "#aab99b");
  x.fillStyle = g;
  roundRect(x, 40, 114, W - 80, 114, 5);
  x.fill();
  x.textAlign = "right";
  x.font = `700 74px ${MONO}`;
  x.fillStyle = "rgba(20,28,18,.13)";
  x.fillText("8888888", W - 54, 196);
  x.fillStyle = "rgba(20,28,18,.9)";
  x.fillText("3.14159", W - 54, 196);
  // tuş bölümünü ayıran çizgi
  x.fillStyle = "#c8452f";
  x.fillRect(26, 264, W - 52, 5);
  return toTex(c);
};

export const calcLegends = () => {
  const [c, x] = make(CALC.w * CALC_PX, CALC.d * CALC_PX);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 46px Arial, sans-serif";
  for (const k of CALC_KEYS) {
    x.fillStyle = k.color === "#d9d4c6" ? "#26272b" : "#f4efe2";
    x.fillText(
      k.label,
      (k.x + CALC.w / 2) * CALC_PX,
      (k.z + CALC.d / 2) * CALC_PX + 2,
    );
  }
  return toTex(c);
};

/* ---------- Silgi kılıfı ---------- */
export const eraserSleeve = () => {
  const [c, x] = make(288, 208);
  for (const [i, col] of ["#1f4f9a", "#f1ecdd", "#20222a"].entries()) {
    x.fillStyle = col;
    x.fillRect(i * 96, 0, 96, 208);
  }
  x.fillStyle = "#1f4f9a";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.translate(144, 104);
  x.rotate(-Math.PI / 2);
  x.font = "800 62px Arial Black, Arial, sans-serif";
  x.fillText("AFU", 0, 4);
  return toTex(c);
};

/* ---------- Ahşap cetvel: 15 cm ---------- */
export const rulerFace = () => {
  const [c, x] = make(1200, 176);
  x.fillStyle = "#c99a55";
  x.fillRect(0, 0, 1200, 176);
  const r = rand(53);
  for (let i = 0; i < 70; i++) {
    x.fillStyle = `rgba(110,66,24,${0.06 + r() * 0.16})`;
    x.fillRect(0, r() * 176, 1200, 1 + r() * 3);
  }
  x.fillStyle = "#2a1c0c";
  x.textAlign = "center";
  x.font = "700 34px Arial, sans-serif";
  for (let mm = 0; mm <= 150; mm++) {
    const px = 30 + mm * 7.6;
    x.fillRect(px - 1, 0, 2, mm % 10 ? (mm % 5 ? 26 : 38) : 54);
    if (mm % 10 === 0) x.fillText(String(mm / 10), px, 92);
  }
  return toTex(c);
};

/* ---------- Duvardaki şipşak fotoğraflar ---------- */
export const photoTexture = (kind: "sunset" | "render") => {
  const W = 420;
  const H = 500;
  const [c, x] = make(W, H);
  x.fillStyle = "#ece6d6";
  x.fillRect(0, 0, W, H);
  x.save();
  x.beginPath();
  x.rect(28, 30, 364, 364);
  x.clip();
  x.translate(28, 30);
  if (kind === "sunset") {
    const g = x.createLinearGradient(0, 0, 0, 230);
    g.addColorStop(0, "#3b2a5c");
    g.addColorStop(0.55, "#c4506a");
    g.addColorStop(1, "#f6a94e");
    x.fillStyle = g;
    x.fillRect(0, 0, 364, 232);
    x.fillStyle = "#ffe2a0";
    x.beginPath();
    x.arc(206, 206, 44, 0, Math.PI * 2);
    x.fill();
    // karşı kıyı
    x.fillStyle = "#4a2744";
    x.beginPath();
    x.moveTo(0, 214);
    for (let i = 0; i <= 26; i++)
      x.lineTo(
        i * 14,
        212 - Math.abs(Math.sin(i * 0.9) * 13 + Math.sin(i * 2.3) * 7),
      );
    x.lineTo(364, 236);
    x.lineTo(0, 236);
    x.fill();
    const s = x.createLinearGradient(0, 230, 0, 364);
    s.addColorStop(0, "#b4586a");
    s.addColorStop(1, "#231a3c");
    x.fillStyle = s;
    x.fillRect(0, 230, 364, 134);
    const r = rand(61);
    for (let i = 0; i < 60; i++) {
      const y = 234 + r() * 122;
      x.fillStyle = `rgba(255,214,150,${0.15 + r() * 0.5})`;
      x.fillRect(
        206 + (r() - 0.5) * (30 + (y - 234) * 0.9),
        y,
        8 + r() * 26,
        2,
      );
    }
  } else {
    // tel kafes simit: her bilgisayar grafikçisinin ilk işi
    x.fillStyle = "#04120a";
    x.fillRect(0, 0, 364, 364);
    x.strokeStyle = "rgba(94,240,150,.75)";
    x.lineWidth = 1.6;
    const at = (u: number, v: number): [number, number] => {
      const R = 104 + 46 * Math.cos(v);
      const [px, py, pz] = [R * Math.cos(u), 46 * Math.sin(v), R * Math.sin(u)];
      return [182 + px, 178 + py * Math.cos(0.75) + pz * Math.sin(0.75) * 0.95];
    };
    const loop = (n: number, f: (t: number) => [number, number]) => {
      x.beginPath();
      for (let i = 0; i <= n; i++) x.lineTo(...f((i / n) * Math.PI * 2));
      x.stroke();
    };
    for (let i = 0; i < 28; i++) loop(18, (t) => at((i / 28) * Math.PI * 2, t));
    for (let i = 0; i < 12; i++) loop(56, (t) => at(t, (i / 12) * Math.PI * 2));
  }
  x.restore();
  x.fillStyle = "#26386b";
  x.textAlign = "center";
  x.font = `700 38px ${HAND}`;
  x.fillText(kind === "sunset" ? "yaz '86" : "ilk render!", W / 2, 452);
  return toTex(c);
};

/* ---------- Kahve yüzeyi: kenarda köpük halkası ve kabarcıklar ---------- */
export const coffeeTop = () => {
  const S = 256;
  const [c, x] = make(S, S);
  const r = rand(29);
  const g = x.createRadialGradient(128, 128, 20, 128, 128, 128);
  g.addColorStop(0, "#1c0e07");
  g.addColorStop(0.8, "#24120a");
  g.addColorStop(0.93, "#5a3319");
  g.addColorStop(1, "#7a4a26");
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2;
    const d = i < 65 ? 104 + r() * 20 : 60 + r() * 45;
    x.strokeStyle = `rgba(190,134,84,${0.25 + r() * 0.5})`;
    x.lineWidth = 1.2;
    x.beginPath();
    x.arc(
      128 + Math.cos(a) * d,
      128 + Math.sin(a) * d,
      1 + r() * 3.4,
      0,
      Math.PI * 2,
    );
    x.stroke();
  }
  return toTex(c);
};

/* ---------- Buhar için yumuşak lekeler ---------- */
export const puffTexture = () => {
  const [c, x] = make(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.9)");
  g.addColorStop(0.5, "rgba(255,255,255,.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return toTex(c);
};

/* ---------- El: gözenekli deri kabartması ve oduncu gömleği kumaşı (ikisi de döşenir) ---------- */
export const skinTexture = () => {
  const S = 256;
  const [c, x] = make(S, S);
  x.fillStyle = "#b4b4b4";
  x.fillRect(0, 0, S, S);
  // ince deri çizgileri: birbirini kesen kısa yaylar. Kenardan taşan karşı kenarda sürer
  const wrap = (draw: () => void) => {
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S]) {
        x.save();
        x.translate(dx, dy);
        draw();
        x.restore();
      }
  };
  for (let i = 0; i < 420; i++) {
    const px = Math.random() * S;
    const py = Math.random() * S;
    const a = (i % 3) * 1.05 + Math.random() * 0.5;
    const len = 9 + Math.random() * 16;
    const bend = Math.random() * 6 - 3;
    x.strokeStyle = `rgba(40,40,40,${0.16 + Math.random() * 0.22})`;
    x.lineWidth = 0.9 + Math.random() * 0.8;
    wrap(() => {
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(
        px + Math.cos(a) * len * 0.5 - Math.sin(a) * bend,
        py + Math.sin(a) * len * 0.5 + Math.cos(a) * bend,
        px + Math.cos(a) * len,
        py + Math.sin(a) * len,
      );
      x.stroke();
    });
  }
  for (let i = 0; i < 260; i++) {
    const px = Math.random() * S;
    const py = Math.random() * S;
    x.fillStyle = `rgba(20,20,20,${0.2 + Math.random() * 0.25})`;
    wrap(() => x.fillRect(px, py, 1.6, 1.6));
  }
  const t = toTex(c);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export const flannelTexture = () => {
  const S = 512;
  const [c, x] = make(S, S);
  x.fillStyle = "#7d1f1c";
  x.fillRect(0, 0, S, S);
  // ekose: aynı şeritler iki yönde, yarı saydam üst üste biner
  const bands: [number, number, string][] = [
    [40, 150, "rgba(16,18,24,.62)"],
    [262, 26, "rgba(16,18,24,.55)"],
    [330, 10, "rgba(226,196,140,.5)"],
    [400, 60, "rgba(16,18,24,.4)"],
    [112, 7, "rgba(226,196,140,.42)"],
  ];
  for (const [at, w, color] of bands) {
    x.fillStyle = color;
    x.fillRect(at, 0, w, S);
    x.fillRect(0, at, S, w);
  }
  // çapraz dimi dokuması ve tüylenme
  const img = x.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const px = (i / 4) % S;
    const py = Math.floor(i / 4 / S);
    const twill = (px + py) % 8 < 4 ? 1.08 : 0.86;
    const k = twill * (0.9 + Math.random() * 0.22);
    img.data[i] *= k;
    img.data[i + 1] *= k;
    img.data[i + 2] *= k;
  }
  x.putImageData(img, 0, 0);
  const t = toTex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// Kolun dağıldığı pikseller: yeşil kanalda 0,5–1 arası rastgele eşik (kumaşta ~3 mm'lik kareler)
export const pixelNoise = () => {
  const S = 72;
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < data.length; i += 4)
    data[i + 1] = 129 + Math.random() * 126;
  const t = new THREE.DataTexture(data, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(1 / 3);
  t.needsUpdate = true;
  return t;
};

/* ---------- Kupa yazısı ---------- */
export const mugLabel = () => {
  const [c, x] = make(512, 256);
  x.fillStyle = "#f6f0e0";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "800 150px Arial Black, Arial, sans-serif";
  x.fillText("AFU", 256, 112);
  x.font = `700 34px ${MONO}`;
  x.letterSpacing = "10px";
  x.fillText("WORLD'S BEST DEV", 262, 216);
  return toTex(c);
};

/* ---------- Önbellekli erişim: aynı dokuyu birden çok parça paylaşır ---------- */
const cache = new Map<string, unknown>();
const once = <T>(key: string, fn: () => T): T => {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key) as T;
};
export const getGrain = () => once("grain", grainBump);
export const getPlate = (text: string) =>
  once(`plate:${text}`, () => plateTexture(text));
export const getWall = () => once("wall", wallpaperMap);
export const getCalendar = () => once("calendar", calendarTexture);
export const getWood = () =>
  once("wood", () => {
    const { map, bump } = woodMaps();
    // ince kenar yüzeyleri için sıkıştırılmış tahta deseni
    const edge = map.clone();
    edge.wrapS = edge.wrapT = THREE.RepeatWrapping;
    edge.repeat.set(1, 0.07);
    edge.needsUpdate = true;
    return { map, bump, edge };
  });

/* ---------- Kağıt yığınının yan yüzü: ince satırlar ---------- */
export const pagesMap = () => {
  const [c, x] = make(256, 256);
  const r = rand(41);
  x.fillStyle = "#efe7cf";
  x.fillRect(0, 0, 256, 256);
  // yapraklar eşit değil: kimi koyu, kimi sararmış, kimi biraz içeride
  for (let y = 0; y < 256; y += 3) {
    x.fillStyle = `rgba(${r() < 0.3 ? "150,112,58" : "90,70,40"},${0.12 + r() * 0.34})`;
    x.fillRect(0, y, 256, 1 + r() * 1.2);
    if (r() < 0.3) {
      x.fillStyle = "rgba(70,50,26,.3)";
      x.fillRect(r() * 200, y, 30 + r() * 110, 2);
    }
  }
  return toTex(c);
};
export const getPages = () => once("pages", pagesMap);
export const getPad = () => once("pad", padMap);
export const getNotepad = () => once("notepad", notepadTop);
export const getKeyFaces = () => once("keyFaces", keyFaces);
export const getKeyboardPrint = () => once("keyboardPrint", keyboardPrint);
export const getControlPrint = () => once("controlPrint", controlPrint);
export const getModelPrint = () => once("modelPrint", modelPrint);
export const getClock = () => once("clock", clockFace);
export const getCalcFace = () => once("calcFace", calcFace);
export const getCalcLegends = () => once("calcLegends", calcLegends);
export const getEraser = () => once("eraser", eraserSleeve);
export const getCoffee = () => once("coffee", coffeeTop);
export const getRuler = () => once("ruler", rulerFace);
export const getPhoto = (k: "sunset" | "render") =>
  once(`photo:${k}`, () => photoTexture(k));
export const getCloth = () => once("cloth", clothBump);
export const getPuff = () => once("puff", puffTexture);
export const getSkin = () => once("skin", skinTexture);
export const getFlannel = () => once("flannel", flannelTexture);
export const getPixels = () => once("pixels", pixelNoise);
export const getMugLabel = () => once("mugLabel", mugLabel);
export const getCassette = () => once("cassette", cassetteFace);
export const getStrip = () => once("strip", stripTop);
export const getSpine = (title: string) =>
  once(`spine:${title}`, () => spineText(title));
export const getCover = (title: string) =>
  once(`cover:${title}`, () => bookCover(title));
const DISK = '3.5" DS,HD';
export const getFloppy = (k: "blue" | "black") =>
  once(`floppy:${k}`, () =>
    k === "blue"
      ? floppyFace({
          body: ["#2f4f86", "#1a2f57"],
          stripe: "#c0392b",
          title: "AFU OS",
          sub: DISK,
        })
      : floppyFace({
          body: ["#2b2b30", "#141417"],
          stripe: "#1f6f4a",
          title: "BACKUP",
          sub: DISK,
        }),
  );
