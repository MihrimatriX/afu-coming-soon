import * as THREE from "three";
import { buildKeys, KB_W } from "./keyboard-layout";

// Klavyenin bütün tuşları tek geometri: konik yanlar, yuvarlatılmış üst kenar, parmağa göre çukur yüz.
// UV'ler klavyeye üstten izdüşürülür, yani tuş rengi ve yazısı tek dokudan gelir ve tuşla birlikte iner.
// Her tuş aynı sayıda köşe ve üçgen kullanır: tuş numarası doğrudan aralığa (ve ışının çarptığı yüze) çevrilir.

const HEIGHT = 0.0092;
const GAP = 0.0012; // komşu tuşla aradaki boşluğun yarısı
const TAPER = 0.0012; // üst yüz tabandan bu kadar içeride
const ROUND = 0.0008; // üst kenarın yuvarlaklığı
const DISH = 0.0007; // üst yüzün çukurluğu
const ARC = 4; // köşe başına parça

const RING = 4 * (ARC + 1);
// halkalar aşağıdan yukarı, sonra kenardan merkeze: [içeri kayma, yükseklik, üst yüzdeki oran]
const LEVELS: [inset: number, y: number, t: number][] = [
  [0, 0, 1],
  [TAPER, HEIGHT - ROUND, 1],
  [TAPER + ROUND * 0.3, HEIGHT - ROUND * 0.3, 1],
  [TAPER + ROUND, HEIGHT, 1],
  [TAPER + ROUND, HEIGHT, 0.7],
  [TAPER + ROUND, HEIGHT, 0.35],
  [TAPER + ROUND, HEIGHT, 0],
];
const TOP = 3; // bu halkadan itibaren üst yüz
const VERTS = RING * LEVELS.length;
const TRIS = RING * 2 * (LEVELS.length - 1);

export const keyOfFace = (face: number) => Math.floor(face / TRIS);

export const keycapGeometry = () => {
  const { keys, depth } = buildKeys();
  const pos = new Float32Array(keys.length * VERTS * 3);
  const uv = new Float32Array(keys.length * VERTS * 2);
  const idx: number[] = [];
  let v = 0;
  for (const k of keys) {
    const start = v;
    const space = k.w > 0.1; // boşluk tuşu çukur değil, bombeli
    LEVELS.forEach(([inset, y, t], l) => {
      const hx = k.w / 2 - GAP - inset;
      const hz = k.d / 2 - GAP - inset;
      const r = 0.0022;
      for (let c = 0; c < 4; c++) {
        const sx = c === 0 || c === 3 ? 1 : -1;
        const sz = c < 2 ? 1 : -1;
        for (let i = 0; i <= ARC; i++) {
          const a = ((c + i / ARC) * Math.PI) / 2;
          const lx = (sx * (hx - r) + Math.cos(a) * r) * t;
          const lz = (sz * (hz - r) + Math.sin(a) * r) * t;
          let ly = y;
          if (l >= TOP)
            ly += space
              ? DISH * 0.8 * (1 - (lz / hz) ** 2)
              : -DISH * (1 - (lx / hx) ** 2);
          const px = k.x + lx;
          const pz = k.z + lz;
          pos.set([px, ly, pz - depth / 2], v * 3);
          uv.set([px / KB_W + 0.5, 1 - pz / depth], v * 2);
          v++;
        }
      }
    });
    for (let l = 0; l < LEVELS.length - 1; l++)
      for (let i = 0; i < RING; i++) {
        const a = start + l * RING + i;
        const a1 = start + l * RING + ((i + 1) % RING);
        idx.push(a, a + RING, a1, a + RING, a1 + RING, a1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage),
  );
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, keys, depth, rest: pos.slice() };
};

// i. tuşu dinlenme konumundan `dip` kadar aşağı indir; GPU'ya yalnızca o tuşun köşeleri gider
export const dipKey = (
  geo: THREE.BufferGeometry,
  rest: Float32Array,
  i: number,
  dip: number,
) => {
  const attr = geo.attributes.position as THREE.BufferAttribute;
  const from = i * VERTS;
  for (let v = from; v < from + VERTS; v++) attr.setY(v, rest[v * 3 + 1] - dip);
  attr.addUpdateRange(from * 3, VERTS * 3);
  attr.needsUpdate = true;
};
