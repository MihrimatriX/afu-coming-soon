"use client";

import { useLayoutEffect, type FC } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

// Yansımalar için ışık levhaları: [renk, güç, konum, ölçek]
type Panel = [
  color: string,
  intensity: number,
  position: THREE.Vector3Tuple,
  scale: THREE.Vector3Tuple,
];

const PANELS: Panel[] = [
  ["#eaffef", 9, [0, 1.4, -0.5], [2.4, 0.16, 1]], // tavandaki floresan
  ["#eaffef", 3.2, [0.3, 1.25, 1.7], [1.5, 0.22, 1]], // arkadan dolgu
  ["#9fc4a8", 0.5, [-2, 0.6, 1], [2, 1, 1]], // soldan zayıf dolgu
];

// drei'nin <Environment>+<Lightformer> ikilisinin yaptığını tek seferlik ve elle yapar: levhaları ayrı bir
// sahneye koyup küp kamerayla bir kez çizer, sonucu scene.environment yapar. drei'nin Environment'ı
// HDR/EXR/gainmap yükleyicilerini de pakete soktuğu için (~60 KB) burada kullanılmıyor.
export const EnvLights: FC<{ resolution?: number; background?: string }> = ({
  resolution = 256,
  background = "#040504",
}) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useLayoutEffect(() => {
    const virtual = new THREE.Scene();
    virtual.background = new THREE.Color(background);

    const geometry = new THREE.PlaneGeometry(1, 1);
    const materials = PANELS.map(([color, intensity, position, scale]) => {
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.scale.set(...scale);
      // Lightformer gibi: levha merkeze bakar
      mesh.lookAt(0, 0, 0);
      virtual.add(mesh);
      return material;
    });

    const fbo = new THREE.WebGLCubeRenderTarget(resolution, {
      type: THREE.HalfFloatType,
    });
    const camera = new THREE.CubeCamera(0.1, 1000, fbo);
    virtual.add(camera);

    const autoClear = gl.autoClear;
    gl.autoClear = true;
    camera.update(gl, virtual);
    gl.autoClear = autoClear;

    const prev = scene.environment;
    scene.environment = fbo.texture;

    return () => {
      scene.environment = prev;
      fbo.dispose();
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    };
  }, [gl, scene, resolution, background]);

  return null;
};
