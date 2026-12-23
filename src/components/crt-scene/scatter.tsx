"use client";

import { useLayoutEffect, useRef, type FC, type ReactNode } from "react";
import * as THREE from "three";

// Aynı küçük parçadan çok sayıda (diken, taş, yarık, halka): tek çizim çağrısı.
// Süs oldukları için elin ışın testine girmezler.
export const Scatter: FC<{
  at: THREE.Matrix4[];
  colors?: string[];
  shadow?: boolean;
  children: ReactNode; // geometri + malzeme
}> = ({ at, colors, shadow = false, children }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const c = new THREE.Color();
    at.forEach((mat, i) => {
      m.setMatrixAt(i, mat);
      if (colors) m.setColorAt(i, c.set(colors[i]));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [at, colors]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, at.length]}
      userData={{ noShadow: !shadow }}
      raycast={() => null}
    >
      {children}
    </instancedMesh>
  );
};

// Konum + isteğe bağlı yön ve ölçekten matris
export const place = (
  p: THREE.Vector3Tuple,
  q = new THREE.Quaternion(),
  s: THREE.Vector3Tuple = [1, 1, 1],
) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    q,
    new THREE.Vector3(...s),
  );
