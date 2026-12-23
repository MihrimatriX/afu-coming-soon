"use client";

import { useEffect, useMemo, type FC, type RefObject } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

// Cilalı masadaki yansıma. Masa düzlemi y=0: kamera düzleme göre aynalanır, sahne küçük bir tampona bir kez
// daha çizilir ve tabla malzemesi bu görüntüyü Fresnel ile üstüne ekler. Tamponun mip seviyeleri
// bulanıklık verir: gözenekli yerler mat, cilalı yerler daha net yansıtır.

const uniforms = {
  uReflMap: { value: null as THREE.Texture | null },
  uReflMatrix: { value: new THREE.Matrix4() },
  uReflOn: { value: 0 },
};

// Tabla malzemesinin onBeforeCompile'ı. roughnessMap ve bumpMap dolu olmalı.
export const reflectOnDesk = (s: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(s.uniforms, uniforms);
  s.vertexShader = s.vertexShader
    .replace(
      "#include <common>",
      `#include <common>
      uniform mat4 uReflMatrix;
      varying vec4 vRefl;`,
    )
    .replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vRefl = uReflMatrix * modelMatrix * vec4(transformed, 1.0);`,
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
      uniform sampler2D uReflMap;
      uniform float uReflOn;
      varying vec4 vRefl;`,
    )
    .replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
      // lambanın kendisi zaten yansımada görünüyor: aynı yere düşen doğrudan parlama kısılır
      if (uReflOn > 0.0) {
        vec3 ds = reflectedLight.directSpecular;
        reflectedLight.directSpecular = ds / (1.0 + 5.0 * max(ds.r, max(ds.g, ds.b)));
        #ifdef USE_CLEARCOAT
          vec3 cs = clearcoatSpecularDirect;
          clearcoatSpecularDirect = cs / (1.0 + 5.0 * max(cs.r, max(cs.g, cs.b)));
        #endif
      }`,
    )
    .replace(
      "#include <opaque_fragment>",
      `if (uReflOn > 0.0) {
        vec2 ruv = vRefl.xy / vRefl.w + (normal - nonPerturbedNormal).xy * 0.06;
        float rough = texture2D(roughnessMap, vRoughnessMapUv).g;
        float lod = 0.8 + rough * 3.0;
        // parlak yüzeyde yansıma dikey yönde daha çok dağılır
        vec3 r = vec3(0.0);
        float sum = 0.0;
        for (int i = -3; i <= 3; i++) {
          for (int j = -1; j <= 1; j++) {
            float w = 1.0 / (1.0 + float(i * i) * 0.25 + float(j * j));
            r += textureLod(uReflMap, ruv + vec2(float(j) * 0.0022, float(i) * 0.0044) * (0.4 + rough), lod).rgb * w;
            sum += w;
          }
        }
        float nv = saturate(dot(nonPerturbedNormal, normalize(vViewPosition)));
        float fres = 0.05 + 0.95 * pow(1.0 - nv, 4.0);
        r /= sum;

        // parlak kaynaklar (lav lambası) masada patlamasın: 0,4'ün üstü yumuşakça bastırılır
        float peak = max(r.r, max(r.g, r.b));
        float over = max(peak - 0.4, 0.0);
        r *= (min(peak, 0.4) + over / (1.0 + over * 2.5)) / max(peak, 1e-4);
        outgoingLight += r * fres * uReflOn;
      }
      #include <opaque_fragment>`,
    );
};

const WIDTH = 1024;
const STRENGTH = 1.7;
// Yansımada masanın altı kesilir: yakın düzlem yerine masa düzlemi (Lengyel'in eğik yakın düzlemi)
const PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0005);

export const DeskReflection: FC<{
  desk: RefObject<THREE.Object3D | null>;
  on: boolean;
}> = ({ desk, on }) => {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const { rt, cam, v } = useMemo(
    () => ({
      rt: new THREE.WebGLRenderTarget(WIDTH, Math.round(WIDTH / aspect), {
        type: THREE.HalfFloatType,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      }),
      cam: new THREE.PerspectiveCamera(),
      v: {
        dir: new THREE.Vector3(),
        plane: new THREE.Plane(),
        clip: new THREE.Vector4(),
        q: new THREE.Vector4(),
      },
    }),
    [aspect],
  );
  useEffect(() => {
    uniforms.uReflMap.value = rt.texture;
    return () => {
      uniforms.uReflMap.value = null;
      rt.dispose();
    };
  }, [rt]);
  useEffect(() => {
    uniforms.uReflOn.value = on ? STRENGTH : 0;
    return () => void (uniforms.uReflOn.value = 0);
  }, [on]);

  // öncelik 0.25: eşyalar yerleştikten sonra, efekt katmanından önce (autoClear bu aralıkta açık)
  useFrame(({ gl, scene, camera }) => {
    if (!on || !desk.current) return;
    camera.updateMatrixWorld();
    camera.getWorldDirection(v.dir);
    cam.position.set(camera.position.x, -camera.position.y, camera.position.z);
    cam.lookAt(
      cam.position.x + v.dir.x,
      cam.position.y - v.dir.y,
      cam.position.z + v.dir.z,
    );
    cam.updateMatrixWorld();
    const p = cam.projectionMatrix.copy(camera.projectionMatrix);
    uniforms.uReflMatrix.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(p)
      .multiply(cam.matrixWorldInverse);

    v.plane.copy(PLANE).applyMatrix4(cam.matrixWorldInverse);
    const { normal: n, constant } = v.plane;
    const e = p.elements;
    v.clip.set(n.x, n.y, n.z, constant);
    v.q.set(
      (Math.sign(n.x) + e[8]) / e[0],
      (Math.sign(n.y) + e[9]) / e[5],
      -1,
      (1 + e[10]) / e[14],
    );
    v.clip.multiplyScalar(2 / v.clip.dot(v.q));
    e[2] = v.clip.x;
    e[6] = v.clip.y;
    e[10] = v.clip.z + 1;
    e[14] = v.clip.w;

    const prev = gl.getRenderTarget();
    const shadows = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false; // gölge haritası ana çizimde zaten güncelleniyor
    desk.current.visible = false; // hem gereksiz hem de tamponu okurken tampona çizmiş olurdu
    gl.setRenderTarget(rt);
    gl.clear();
    gl.render(scene, cam);
    gl.setRenderTarget(prev);
    desk.current.visible = true;
    gl.shadowMap.autoUpdate = shadows;
  }, 0.25);
  return null;
};
