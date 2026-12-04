import * as THREE from "three";
import { fetchLtc } from "./ltc-fetch";

// RectAreaLightUniformsLib.init() yerine: aynı LTC dokularını public/ltc.bin'den (half-float) kurar.
// Tablo three'de JS dizisi olarak ~315 KB yer tutuyor; ikili dosya 64 KB ve 3B paketle paralel iner.
// Dosya scripts/gen-ltc.mjs ile üretilir.
const SIZE = 64;
const TEXELS = SIZE * SIZE * 4;

const texture = (
  data: Uint16Array | Float32Array,
  type: THREE.TextureDataType,
) => {
  const t = new THREE.DataTexture(
    data,
    SIZE,
    SIZE,
    THREE.RGBAFormat,
    type,
    THREE.UVMapping,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
    THREE.LinearFilter,
    THREE.NearestFilter,
    1,
  );
  t.needsUpdate = true;
  return t;
};

const toFloat = (half: Uint16Array) =>
  Float32Array.from(half, (h) => THREE.DataUtils.fromHalfFloat(h));

let pending: Promise<void> | null = null;

// Sahne dokuları üretirken beklenir; indirme çoğunlukla crt-page'de çoktan başlamış olur
export const loadLtc = () =>
  (pending ??= fetchLtc().then((buf) => {
    const half1 = new Uint16Array(buf, 0, TEXELS);
    const half2 = new Uint16Array(buf, TEXELS * 2, TEXELS);
    const lib = THREE.UniformsLib as unknown as Record<
      string,
      THREE.DataTexture
    >;
    lib.LTC_HALF_1 = texture(half1, THREE.HalfFloatType);
    lib.LTC_HALF_2 = texture(half2, THREE.HalfFloatType);
    lib.LTC_FLOAT_1 = texture(toFloat(half1), THREE.FloatType);
    lib.LTC_FLOAT_2 = texture(toFloat(half2), THREE.FloatType);
  }));
