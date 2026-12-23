import * as THREE from "three";

// Prosedürel sağ el. Yerel eksenler: x yana (başparmak -x), y el sırtı (+y), z bileğe doğru (+z),
// parmaklar -z yönüne uzanır. Ölçüler metre, gerçek bir yetişkin elinin oranlarında.
//
// Deri tek parçadır: kemikler (konik kapsüller) yumuşak birleşimle tek bir uzaklık alanına (SDF) katılır,
// yüzey "surface nets" ile çıkarılır. Parmak araları, boğumlar ve bilek böylece dikişsiz birleşir.
// Normaller ve oyuk gölgeleri (AO) de aynı alandan okunur.

type V = THREE.Vector3;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { smoothstep, clamp } = THREE.MathUtils;

/* ---------- İskelet ---------- */
// taban + parça boyları + eklem bükümleri → eklem noktaları. up: son boğumun sırt yönü
type Chain = { points: V[]; up: V };

// yaw: yana sapma (+ → +x), pitch: aşağı eğim
const chain = (
  base: V,
  yaw: number,
  pitch: number,
  lens: number[],
  bends: number[],
): Chain => {
  const turn = (d: V) =>
    d.applyAxisAngle(v(1, 0, 0), -pitch).applyAxisAngle(v(0, 1, 0), -yaw);
  const dir = turn(v(0, 0, -1));
  const up = turn(v(0, 1, 0));
  const points = [base.clone()];
  lens.forEach((len, i) => {
    // bükülme parmağın yan ekseni etrafında: avuca doğru kıvrılır
    const side = dir.clone().cross(up).normalize();
    dir.applyAxisAngle(side, -bends[i]);
    up.applyAxisAngle(side, -bends[i]);
    points.push(points[points.length - 1].clone().addScaledVector(dir, len));
  });
  return { points, up };
};

type Digit = Chain & { radii: number[] };
const digit = (
  base: V,
  yaw: number,
  pitch: number,
  lens: number[],
  bends: number[],
  radii: number[],
): Digit => ({ ...chain(base, yaw, pitch, lens, bends), radii });

// Noktalar: boğum (MCP), orta eklem (PIP), uç eklem (DIP), uç
const FINGERS: Digit[] = [
  // işaret: neredeyse düz
  digit(
    v(-0.026, 0.001, 0.001),
    -0.03,
    -0.02,
    [0.043, 0.025, 0.019],
    [0.03, 0.13, -0.05],
    [0.0098, 0.0087, 0.0078, 0.0069],
  ),
  // orta, yüzük, serçe: avuca kıvrık
  digit(
    v(-0.007, 0.003, -0.002),
    0.01,
    -0.08,
    [0.046, 0.028, 0.019],
    [1.4, 1.78, 0.95],
    [0.0102, 0.0094, 0.0084, 0.0073],
  ),
  digit(
    v(0.012, 0.001, 0.002),
    0.05,
    -0.08,
    [0.043, 0.026, 0.018],
    [1.46, 1.78, 0.95],
    [0.0096, 0.0088, 0.0079, 0.0069],
  ),
  digit(
    v(0.029, -0.002, 0.01),
    0.11,
    -0.1,
    [0.034, 0.02, 0.016],
    [1.5, 1.72, 0.9],
    [0.0086, 0.0077, 0.0069, 0.0061],
  ),
];
// başparmak: kökü avuç içindeki kasta, işaret parmağının altından orta parmağın yanına kıvrılır
const THUMB: Digit = {
  points: [
    v(-0.016, -0.005, 0.084),
    v(-0.04, -0.013, 0.048),
    v(-0.044, -0.024, 0.018),
    v(-0.035, -0.03, -0.009),
  ],
  up: v(-0.75, 0.62, -0.25).normalize(),
  radii: [0.0142, 0.0107, 0.0098, 0.0082],
};
// el tarağı kemiklerinin bilekteki uçları
const CARPAL = [
  v(-0.016, 0.001, 0.092),
  v(-0.005, 0.002, 0.095),
  v(0.006, 0.001, 0.095),
  v(0.016, -0.001, 0.092),
];
// ön kol: bilekten itibaren hafif aşağı kırılır (yukarıdan bastıran elin doğal duruşu)
const WRIST = v(0, -0.001, 0.102);
const ARM = v(0, -Math.sin(0.34), Math.cos(0.34));
const ARM_UP = v(0, Math.cos(0.34), Math.sin(0.34));
// el sırtındaki damarlar: [x, z] izleri
const VEINS: [number, number][][] = [
  [
    [-0.017, 0.012],
    [-0.012, 0.035],
    [-0.015, 0.06],
    [-0.009, 0.095],
  ],
  [
    [0.021, 0.016],
    [0.0165, 0.036],
    [0.009, 0.056],
    [0.002, 0.09],
  ],
  [
    [0.003, 0.014],
    [0.004, 0.032],
    [0.004, 0.05],
  ],
];

/* ---------- Uzaklık alanı ---------- */
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
// konik kapsül
const bone = (
  x: number,
  y: number,
  z: number,
  a: V,
  b: V,
  ra: number,
  rb: number,
  belly = 0, // eklemler arasındaki et
) => {
  const bx = b.x - a.x;
  const by = b.y - a.y;
  const bz = b.z - a.z;
  const px = x - a.x;
  const py = y - a.y;
  const pz = z - a.z;
  const h = clamp(
    (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz),
    0,
    1,
  );
  return (
    Math.hypot(px - bx * h, py - by * h, pz - bz * h) -
    (ra + (rb - ra) * h + belly * 4 * h * (1 - h))
  );
};
const ball = (x: number, y: number, z: number, c: V, r: number) =>
  Math.hypot(x - c.x, y - c.y, z - c.z) - r;
const bump = (d: number, w: number) => Math.exp(-((d / w) ** 2));

const veinDistance = (x: number, z: number) => {
  let best = 1;
  for (const path of VEINS)
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, az] = path[i];
      const [bx, bz] = path[i + 1];
      const h = clamp(
        ((x - ax) * (bx - ax) + (z - az) * (bz - az)) /
          ((bx - ax) ** 2 + (bz - az) ** 2),
        0,
        1,
      );
      best = Math.min(
        best,
        Math.hypot(x - ax - (bx - ax) * h, z - az - (bz - az) * h),
      );
    }
  return best;
};

const PALM_FILL: [V, V, number, number][] = [
  [v(-0.012, -0.005, 0.024), v(0.006, -0.004, 0.08), 0.0115, 0.0125],
  [v(0.026, -0.007, 0.036), v(0.017, -0.006, 0.084), 0.0105, 0.0125], // serçe tarafındaki kas
];
const ULNA = v(0.02, 0.003, 0.122); // bileğin dışındaki kemik çıkıntısı

const skinDistance = (x: number, y: number, z: number) => {
  // avuç: el tarağı kemikleri + dolgu kasları
  let palm = 1;
  for (let i = 0; i < 4; i++) {
    const f = FINGERS[i];
    palm = smin(
      palm,
      bone(x, y, z, f.points[0], CARPAL[i], f.radii[0] * 1.04, 0.0128),
      0.011,
    );
  }
  for (const [a, b, ra, rb] of PALM_FILL)
    palm = smin(palm, bone(x, y, z, a, b, ra, rb), 0.012);
  // ön kol: basık kesit
  const ax = x - WRIST.x;
  const ay = y - WRIST.y;
  const az = z - WRIST.z;
  const t = ay * ARM.y + az * ARM.z;
  const h = ay * ARM_UP.y + az * ARM_UP.z;
  const tc = clamp(t, 0, 0.11);
  const arm = (Math.hypot(ax, h * 1.32, t - tc) - (0.0255 + tc * 0.045)) * 0.85;
  palm = smin(palm, arm, 0.016);
  palm = smin(palm, ball(x, y, z, ULNA, 0.0085), 0.01);

  // yumruk kemikleri: parmak köklerinde sırttan hafifçe taşar
  if (z < 0.03)
    for (const f of FINGERS) {
      const p = f.points[0];
      palm = smin(
        palm,
        Math.hypot(x - p.x, y - p.y - 0.0035, z - p.z - 0.001) -
          f.radii[0] * 0.86,
        0.005,
      );
    }

  // el sırtı: tendonlar ve damarlar (yüzey yukarıda ve elin gövdesindeyken)
  if (y > 0 && z > 0 && z < 0.11) {
    const back = smoothstep(y, 0.004, 0.012) * smoothstep(z, 0.006, 0.02);
    const fade = 1 - smoothstep(z, 0.07, 0.1);
    for (let i = 0; i < 4; i++) {
      const p = FINGERS[i].points[0];
      const cx = p.x + ((CARPAL[i].x - p.x) * (z - p.z)) / (CARPAL[i].z - p.z);
      palm -= 0.0012 * bump(x - cx, 0.003) * back * fade;
    }
    palm -= 0.0005 * bump(veinDistance(x, z), 0.0022) * back;
  }

  // başparmak: ilk kemik avuçla geniş bir perdeyle birleşir
  const T = THUMB;
  const [t0, t1, t2, t3] = T.points;
  const root = bone(x, y, z, t0, t1, T.radii[0], T.radii[1]);
  let d = smin(palm, root, 0.014);
  let thumb = smin(root, bone(x, y, z, t1, t2, T.radii[1], T.radii[2]), 0.003);
  thumb = smin(
    thumb,
    bone(x, y, z, t2, t3, T.radii[2], T.radii[3], 0.0007),
    0.0015,
  );
  d = Math.min(d, thumb);

  // parmaklar: yalnızca ilk kemik avuca yumuşakça karışır; kıvrık parmağın ucu avuca yapışmaz
  // ve yan yana parmakların arasında çizgi kalır
  for (const f of FINGERS) {
    const [p0, p1, p2, p3] = f.points;
    const [r0, r1, r2, r3] = f.radii;
    const near = bone(x, y, z, p0, p1, r0, r1, 0.0004);
    let far = smin(near, bone(x, y, z, p1, p2, r1, r2, 0.0003), 0.0015);
    far = smin(far, bone(x, y, z, p2, p3, r2, r3, 0.0004), 0.0012);
    d = Math.min(d, smin(palm, near, 0.009), far);
  }
  return d;
};

/* ---------- Yüzey çıkarma (surface nets) ---------- */
const CELL = 0.0016;
const BLOCK = 4;
const LO = [-0.062, -0.068, -0.098];
const HI = [0.046, 0.028, 0.166]; // ön kol manşetin içinde biter

const extract = () => {
  const n = LO.map(
    (lo, i) => Math.ceil((HI[i] - lo) / CELL / BLOCK) * BLOCK + 1,
  );
  const [nx, ny, nz] = n;
  const grid = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // yüzeyden uzak bloklar tek örnekle geçilir; yalnızca yüzeyin geçtiği bloklar doldurulur
  const reach = ((BLOCK * CELL * Math.sqrt(3)) / 2) * 1.35;
  const half = BLOCK / 2;
  for (let k = 0; k < nz; k += BLOCK)
    for (let j = 0; j < ny; j += BLOCK)
      for (let i = 0; i < nx; i += BLOCK) {
        const c = skinDistance(
          LO[0] + (i + half) * CELL,
          LO[1] + (j + half) * CELL,
          LO[2] + (k + half) * CELL,
        );
        const far = Math.abs(c) > reach;
        for (let kk = k; kk < Math.min(k + BLOCK, nz); kk++)
          for (let jj = j; jj < Math.min(j + BLOCK, ny); jj++)
            for (let ii = i; ii < Math.min(i + BLOCK, nx); ii++)
              grid[at(ii, jj, kk)] = far
                ? c
                : skinDistance(
                    LO[0] + ii * CELL,
                    LO[1] + jj * CELL,
                    LO[2] + kk * CELL,
                  );
      }

  const ids = new Int32Array(grid.length).fill(-1);
  const pos: number[] = [];
  const idx: number[] = [];
  const step = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = at(i, j, k);
        let inside = 0;
        for (let c = 0; c < 8; c++)
          if (
            grid[o + (c & 1) + (c & 2 ? step[1] : 0) + (c & 4 ? step[2] : 0)] <
            0
          )
            inside++;
        if (inside === 0 || inside === 8) continue;
        // köşe: hücrenin kenarlarındaki sıfır geçişlerinin ortalaması
        const s = [0, 0, 0];
        let hits = 0;
        for (let axis = 0; axis < 3; axis++) {
          const u = (axis + 1) % 3;
          const w = (axis + 2) % 3;
          for (let c = 0; c < 4; c++) {
            const a = o + (c & 1 ? step[u] : 0) + (c & 2 ? step[w] : 0);
            const g0 = grid[a];
            const g1 = grid[a + step[axis]];
            if (g0 < 0 === g1 < 0) continue;
            s[axis] += g0 / (g0 - g1);
            s[u] += c & 1;
            s[w] += c >> 1;
            hits++;
          }
        }
        ids[o] = pos.length / 3;
        pos.push(
          LO[0] + (i + s[0] / hits) * CELL,
          LO[1] + (j + s[1] / hits) * CELL,
          LO[2] + (k + s[2] / hits) * CELL,
        );
      }
  // yüzler: işaret değiştiren her kenarın çevresindeki dört hücre
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = at(i, j, k);
        for (let axis = 0; axis < 3; axis++) {
          const a = grid[o] < 0;
          if (a === grid[o + step[axis]] < 0) continue;
          const u = step[(axis + 1) % 3];
          const w = step[(axis + 2) % 3];
          const q = [ids[o - u - w], ids[o - w], ids[o], ids[o - u]];
          if (q.some((x) => x < 0)) continue;
          if (a) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
          else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
        }
      }
  return { pos, idx };
};

/* ---------- Deri: normal, oyuk gölgesi ve renk değişimleri ---------- */
// Yumuşak, tekrarlanabilir leke: ten rengi hiçbir yerde dümdüz değildir
const mottle = (x: number, y: number, z: number) =>
  Math.sin(x * 310 + Math.sin(z * 170) * 2) *
    Math.sin(y * 270 + z * 130) *
    0.5 +
  Math.sin(x * 720 + y * 510) * Math.sin(z * 640) * 0.3;

const skinGeometry = () => {
  const { pos, idx } = extract();
  const count = pos.length / 3;
  const nor = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const p = v();
  const n = v();
  const E = 0.0005;
  const digits = [...FINGERS, THUMB];
  for (let i = 0; i < count; i++) {
    p.fromArray(pos, i * 3);
    const { x, y, z } = p;
    n.set(
      skinDistance(x + E, y, z) - skinDistance(x - E, y, z),
      skinDistance(x, y + E, z) - skinDistance(x, y - E, z),
      skinDistance(x, y, z + E) - skinDistance(x, y, z - E),
    ).normalize();
    n.toArray(nor, i * 3);
    // gözenek dokusu için eğik izdüşüm: yan yüzlerde de uzayıp gitmez
    uv[i * 2] = (x + y * 0.7) / 0.026;
    uv[i * 2 + 1] = (z - y * 0.7) / 0.026;

    // oyuk gölgesi: yüzeyden uzaklaşınca alan aynı hızla artmıyorsa yakında başka yüzey vardır
    let ao = 1;
    for (const [h, w] of [
      [0.004, 0.45],
      [0.011, 0.5],
    ])
      ao -=
        w *
        clamp(
          1 - skinDistance(x + n.x * h, y + n.y * h, z + n.z * h) / h,
          0,
          1,
        );

    // kızarıklık: parmak uçları, boğumlar, avuç içi. çizgi: eklem kırışıkları
    let red = n.y < 0 ? 0.35 : 0;
    let line = 0;
    digits.forEach((f, fi) => {
      const [, j1, j2, tip] = f.points;
      red += bump(p.distanceTo(tip), 0.011) * 0.9;
      for (const [joint, prev, next, k] of [
        [j1, f.points[0], j2, 1],
        [j2, j1, tip, 0.8],
      ] as const) {
        const dist = p.distanceTo(joint);
        if (dist > 0.017) continue;
        // eklem boyunca konum: kırışıklar parmağa dik çizgilerdir
        const dir = next.clone().sub(prev).normalize();
        const s = p.clone().sub(joint).dot(dir);
        const outer = clamp(n.dot(p.clone().sub(joint).normalize()), 0, 1);
        red += bump(dist, 0.012) * 0.45 * k;
        if (fi === 0 || fi === 4)
          for (const o of [-0.0034, 0, 0.0034])
            line += bump(s - o, 0.0007) * outer * k * (o ? 0.6 : 1);
      }
    });
    for (const f of FINGERS)
      red += bump(p.distanceTo(f.points[0]), 0.013) * 0.5;
    const vein =
      y > 0.004 && z > 0.01 && z < 0.1 ? bump(veinDistance(x, z), 0.002) : 0;

    red = Math.min(red, 1);
    const m = 1 + mottle(x, y, z) * 0.035;
    const shade =
      m * (0.34 + 0.66 * clamp(ao, 0, 1)) * (1 - 0.2 * Math.min(line, 1));
    // gölgede kalan deri griye değil kızıla döner (deri altı saçılması)
    const warm = 1 - clamp(ao, 0, 1);
    col[i * 3] = shade * (1 + warm * 0.22 - vein * 0.07);
    col[i * 3 + 1] = shade * (1 - red * 0.13 - vein * 0.015);
    col[i * 3 + 2] = shade * (1 - red * 0.15 + vein * 0.03);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};

/* ---------- Tırnak: enine kavisli levha; dipte ay, uçta beyaz kenar ---------- */
const nailGeometry = (f: Digit) => {
  const [dip, tip] = f.points.slice(-2);
  const r = f.radii[f.radii.length - 1];
  const T = tip.clone().sub(dip).normalize();
  const N = f.up.clone().addScaledVector(T, -f.up.dot(T)).normalize();
  const L = T.clone().cross(N);
  const U = 14;
  const W = 18;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= W; j++) {
    const s = j / W; // 0 dip, 1 uç
    // iki ucu yuvarlatılmış dikdörtgen
    const e = Math.abs(s * 2 - 1);
    const wide = Math.pow(Math.max(0, 1 - e ** (s < 0.5 ? 3 : 5)), 0.38);
    const along = (-0.95 + s * 1.78) * r;
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1;
      const a = u * wide * 0.86;
      // dibi derinin altına girer; uca doğru parmakla birlikte hafif alçalır
      const lift =
        r * 1.05 -
        0.0011 * (1 - smoothstep(s, 0, 0.16)) -
        r * 0.24 * smoothstep(s, 0.45, 1) ** 2;
      const p = tip
        .clone()
        .addScaledVector(T, along)
        .addScaledVector(L, Math.sin(a) * r * 1.02)
        .addScaledVector(N, lift - (1 - Math.cos(a)) * r * 0.95);
      pos.push(p.x, p.y, p.z);
      const edge = smoothstep(s, 0.8, 0.86);
      const moon = 1 - smoothstep(Math.hypot(u * 0.75, s * 1.1), 0.24, 0.32);
      const rim = 1 - 0.28 * smoothstep(Math.abs(u), 0.82, 1);
      const pink = [0.95, 0.68, 0.61];
      const pale = [0.97, 0.92, 0.85];
      const mix = Math.max(edge, moon * 0.55);
      for (let c = 0; c < 3; c++)
        col.push((pink[c] + (pale[c] - pink[c]) * mix) * rim);
    }
  }
  for (let j = 0; j < W; j++)
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i;
      idx.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/* ---------- Gömlek kolu: manşet, kırışıklar; dirseğe doğru piksellere dağılır ---------- */
const CUFF = 0.038; // manşetin bilekten uzaklığı
const CUFF_LEN = 0.042;
const SLEEVE_END = 0.2;

const onSleeve = (t: number, a: number, w: number, h: number) =>
  WRIST.clone()
    .addScaledVector(ARM, t)
    .addScaledVector(ARM_UP, Math.sin(a) * h)
    .add(v(Math.cos(a) * w, 0, 0));

const sleeveGeometry = () => {
  const R = 72;
  // [bilekten uzaklık, yarıçap payı]: içeriden başlayıp manşetin kalın kenarından dışarı döner
  const rings: [number, number][] = [
    [CUFF + 0.02, -0.0035],
    [CUFF + 0.001, -0.003],
    [CUFF, -0.0015],
    [CUFF + 0.0008, 0],
  ];
  for (let i = 1; i <= 8; i++) rings.push([CUFF + (CUFF_LEN * i) / 8, 0]);
  rings.push([CUFF + CUFF_LEN + 0.0012, -0.0016]);
  for (let i = 1; i <= 44; i++) {
    const t0 = CUFF + CUFF_LEN + 0.002;
    rings.push([t0 + ((SLEEVE_END - t0) * i) / 44, 0]);
  }
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  rings.forEach(([t, dr], j) => {
    const body = smoothstep(t, CUFF + CUFF_LEN, CUFF + CUFF_LEN + 0.03);
    for (let i = 0; i <= R; i++) {
      const a = (i / R) * Math.PI * 2;
      // büzgüler manşetten çıkar, dirseğe doğru enine kırışıklara karışır
      const fold =
        body *
        (0.0017 *
          Math.sin(a * 9 + Math.sin(t * 60) * 1.4) *
          (1 - smoothstep(t, 0.1, 0.19)) +
          0.0022 * Math.sin(t * 190 + Math.sin(a * 2 + 1) * 2.6) +
          0.0012 * Math.sin(t * 330 - a * 3));
      const g = 0.004 * body + (t - CUFF) * 0.06 + dr + fold;
      const p = onSleeve(t, a, 0.0325 + g, 0.0262 + g);
      pos.push(p.x, p.y, p.z);
      uv.push((i / R) * 3, t / 0.07);
      const inner = j < 2 ? 0.25 : 1;
      const dip = inner * (0.86 + clamp(fold * 110, -0.3, 0.14));
      // alfa: piksel gürültüsüyle (0,5–1) çarpılır, 0,5'in altı çizilmez (bkz. getPixels)
      col.push(
        dip,
        dip,
        dip,
        1 - 0.52 * smoothstep(t, 0.09, SLEEVE_END - 0.004),
      );
    }
  });
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < R; i++) {
      const a = j * (R + 1) + i;
      const b = a + R + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/* ---------- Hepsi: bir kez üretilir (yükleme ekranında), sonra paylaşılır ---------- */
const build = () => {
  const [dip, end] = FINGERS[0].points.slice(-2);
  const a = 1.95; // manşet düğmesinin açısı: kameraya bakan yan
  const normal = v(Math.cos(a), 0, 0)
    .addScaledVector(ARM_UP, Math.sin(a))
    .normalize();
  return {
    skin: skinGeometry(),
    nails: [nailGeometry(FINGERS[0]), nailGeometry(THUMB)],
    sleeve: sleeveGeometry(),
    button: {
      pos: onSleeve(CUFF + CUFF_LEN * 0.5, a, 0.0342, 0.0279),
      quat: new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), normal),
    },
    // imlecin değdiği nokta: işaret parmağının en ucu
    tip: end
      .clone()
      .addScaledVector(
        end.clone().sub(dip).normalize(),
        FINGERS[0].radii[3] * 1.02,
      ),
  };
};
let parts: ReturnType<typeof build> | null = null;
export const getHand = () => (parts ??= build());
