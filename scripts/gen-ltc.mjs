// RectAreaLight için LTC tablolarını (2 × 64×64 RGBA) half-float ikili dosyaya yazar: public/ltc.bin
// three'nin RectAreaLightTexturesLib.js'i bu tabloları ~315 KB'lık JS dizisi olarak taşıyor; 3B paketin
// en büyük parçasıydı. İkili hali 64 KB ve JS olarak ayrıştırılması gerekmiyor.
// three sürümü değişirse yeniden üret: node scripts/gen-ltc.mjs
import { writeFileSync } from "node:fs";
import { RectAreaLightTexturesLib } from "three/addons/lights/RectAreaLightTexturesLib.js";

RectAreaLightTexturesLib.init();
const a = RectAreaLightTexturesLib.LTC_HALF_1.image.data;
const b = RectAreaLightTexturesLib.LTC_HALF_2.image.data;
const out = new Uint16Array(a.length + b.length);
out.set(a, 0);
out.set(b, a.length);
writeFileSync(new URL("../public/ltc.bin", import.meta.url), Buffer.from(out.buffer));
console.log("public/ltc.bin", out.byteLength, "bytes");
