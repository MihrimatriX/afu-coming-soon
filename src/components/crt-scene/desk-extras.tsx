"use client";

import { useLayoutEffect, useMemo, useRef, type FC } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { place, Scatter } from "./scatter";
import {
  CALC,
  CALC_KEYS,
  getCalcFace,
  getCalcLegends,
  getEraser,
  getPuff,
  getRuler,
} from "./textures";

/* ---------- Hesap makinesi: güneş pilli, LCD'li ---------- */
export const Calculator: FC = () => {
  const face = useMemo(getCalcFace, []);
  const legends = useMemo(getCalcLegends, []);
  const key = useMemo(
    () => new RoundedBoxGeometry(0.0118, 0.004, 0.0096, 3, 0.0013),
    [],
  );
  const [at, colors] = useMemo(
    () => [
      CALC_KEYS.map((k) => place([k.x, 0.0102, k.z])),
      CALC_KEYS.map((k) => k.color),
    ],
    [],
  );
  return (
    <>
      <RoundedBox
        args={[CALC.w, 0.01, CALC.d]}
        radius={0.003}
        smoothness={3}
        position={[0, 0.005, 0]}
      >
        <meshPhysicalMaterial
          color="#26272b"
          roughness={0.45}
          clearcoat={0.3}
        />
      </RoundedBox>
      <mesh
        position={[0, 0.0101, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ noShadow: true }}
      >
        <planeGeometry args={[CALC.w - 0.006, CALC.d - 0.006]} />
        <meshStandardMaterial map={face} roughness={0.35} />
      </mesh>
      <Scatter at={at} colors={colors} shadow>
        <primitive object={key} attach="geometry" />
        <meshStandardMaterial roughness={0.5} />
      </Scatter>
      <mesh
        position={[0, 0.01225, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ noShadow: true }}
        raycast={() => null}
      >
        <planeGeometry args={[CALC.w, CALC.d]} />
        <meshStandardMaterial
          map={legends}
          transparent
          depthWrite={false}
          roughness={0.8}
        />
      </mesh>
    </>
  );
};

/* ---------- Silgi: karton kılıflı, köşesi kullanılmış ---------- */
export const Eraser: FC = () => {
  const sleeve = useMemo(getEraser, []);
  return (
    <>
      <RoundedBox
        args={[0.044, 0.0108, 0.019]}
        radius={0.0028}
        smoothness={4}
        position={[0, 0.0056, 0]}
      >
        <meshStandardMaterial color="#ece7dc" roughness={0.9} />
      </RoundedBox>
      <mesh position={[-0.006, 0.0058, 0]}>
        <boxGeometry args={[0.027, 0.0116, 0.0198]} />
        <meshStandardMaterial map={sleeve} roughness={0.75} />
      </mesh>
    </>
  );
};

/* ---------- Kalemlik: kurşun kalemler, tükenmez, cetvel, makas ---------- */
type Pose = {
  position: [number, number, number];
  quaternion: [number, number, number, number];
};
// Hesaplanmış duruşlar: her parça tabana basar, ağzın kenarına yaslanır; hiçbiri duvardan
// geçmez ve birbirine girmez. Kutunun ölçüsü ya da parça boyları değişirse yeniden hesaplanmalı.
const POSES: Record<"ruler" | "scissors" | "yellow" | "red" | "blue", Pose> = {
  ruler: {
    position: [-0.0146, 0.006, -0.0067],
    quaternion: [0.0118, -0.9244, 0.0773, 0.3733],
  },
  scissors: {
    position: [0.0016, 0.006, -0.0149],
    quaternion: [0.0254, 0.8964, -0.0804, 0.4352],
  },
  yellow: {
    position: [0.0025, 0.006, 0.0132],
    quaternion: [0.0664, 0, -0.0542, 0.9963],
  },
  red: {
    position: [-0.0134, 0.006, 0.0013],
    quaternion: [0.0482, 0, 0.0709, 0.9963],
  },
  blue: {
    position: [-0.0022, 0.006, -0.0029],
    quaternion: [-0.1299, 0, 0.0033, 0.9915],
  },
};

const Stick: FC<{ r: number; len: number; color: string; end: string }> = ({
  r,
  len,
  color,
  end,
}) => (
  <>
    <mesh position={[0, len / 2, 0]}>
      <cylinderGeometry args={[r, r, len, 6]} />
      <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.8} />
    </mesh>
    <mesh position={[0, len + 0.005, 0]}>
      <cylinderGeometry args={[r * 1.05, r * 1.05, 0.01, 16]} />
      <meshStandardMaterial color="#c9cbd0" metalness={0.5} roughness={0.3} />
    </mesh>
    <mesh position={[0, len + 0.0135, 0]}>
      <cylinderGeometry args={[r, r, 0.008, 16]} />
      <meshStandardMaterial color={end} roughness={0.8} />
    </mesh>
  </>
);

export const PenCup: FC = () => {
  const ruler = useMemo(getRuler, []);
  const cup = useMemo(() => {
    // [yarıçap, yükseklik, ışık]: içerisi dibe doğru kararır
    const pts = [
      [0, 0, 1],
      [0.031, 0, 1],
      [0.0325, 0.002, 1],
      [0.034, 0.09, 1],
      [0.0348, 0.092, 1],
      [0.0342, 0.094, 1],
      [0.0325, 0.093, 0.75],
      [0.032, 0.06, 0.22],
      [0.0312, 0.006, 0.05],
      [0, 0.005, 0.05],
    ];
    const g = new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      64,
    );
    const col = Array.from({ length: 65 }, () =>
      pts.flatMap(([, , k]) => [k, k, k]),
    ).flat();
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, []);
  return (
    <>
      <mesh geometry={cup}>
        <meshPhysicalMaterial
          color="#2d5a55"
          roughness={0.35}
          clearcoat={0.5}
          vertexColors
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* gövdedeki krem şerit */}
      <mesh position={[0, 0.066, 0]}>
        <cylinderGeometry args={[0.0338, 0.0335, 0.012, 64, 1, true]} />
        <meshStandardMaterial color="#e6dfca" roughness={0.5} />
      </mesh>
      <group {...POSES.yellow}>
        <Stick r={0.0036} len={0.128} color="#e5b62a" end="#d8737f" />
      </group>
      <group {...POSES.red}>
        <Stick r={0.0036} len={0.112} color="#c0392b" end="#e8e2d2" />
      </group>
      <group {...POSES.blue}>
        <Stick r={0.0042} len={0.12} color="#1f4f9a" end="#1f4f9a" />
      </group>
      <group {...POSES.ruler}>
        <mesh position={[0, 0.078, 0]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.156, 0.022, 0.0016]} />
          <meshStandardMaterial map={ruler} roughness={0.6} />
        </mesh>
      </group>
      {/* makas: iki halka sap ve ağız */}
      <group {...POSES.scissors}>
        <mesh position={[0, 0.055, 0]}>
          <boxGeometry args={[0.009, 0.11, 0.0022]} />
          <meshStandardMaterial
            color="#b9bcc1"
            metalness={0.8}
            roughness={0.3}
          />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh
            key={s}
            position={[s * 0.0105, 0.122, s * 0.001]}
            scale={[0.85, 1.25, 1]}
          >
            <torusGeometry args={[0.0098, 0.0026, 10, 28]} />
            <meshPhysicalMaterial
              color="#c8452f"
              roughness={0.4}
              clearcoat={0.4}
            />
          </mesh>
        ))}
      </group>
    </>
  );
};

/* ---------- Ataş: tek telden üç kıvrım ---------- */
const clipGeometry = () => {
  const pts: THREE.Vector3[] = [];
  const line = (x: number, z: number) =>
    pts.push(new THREE.Vector3(x, 0.0006, z));
  // merkez (cx, cz), yarıçap r, a0'dan a1'e yay
  const arc = (cx: number, cz: number, r: number, a0: number, a1: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = a0 + ((a1 - a0) * i) / 8;
      line(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
    }
  };
  const H = Math.PI / 2;
  line(0.004, 0.0036);
  line(-0.004, 0.0036);
  arc(-0.0129, 0, 0.0036, H, 3 * H);
  line(0, -0.0036);
  arc(0.0129, -0.0006, 0.003, -H, H);
  line(0, 0.0024);
  arc(-0.0095, 0.0002, 0.0022, H, 3 * H);
  line(-0.002, -0.002);
  line(0.006, -0.002);
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts, false, "centripetal"),
    140,
    0.00055,
    6,
  );
};

export const PaperClip: FC<{ color?: string }> = ({ color = "#c3c6cb" }) => {
  const geo = useMemo(clipGeometry, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} metalness={1} roughness={0.28} />
    </mesh>
  );
};

/* ---------- Havada asılı tozlar: lambanın ışığında yavaşça süzülür ---------- */
const MOTES = 110;
// Ayrı katman: yalnızca ana kamera görür. Temas gölgesinin kamerası ve elin ışın testi görmez
// (Points'in ışın eşiği varsayılan 1 m'dir; her ışını yakalar, el masaya konamazdı).
const DUST_LAYER = 1;

export const DustMotes: FC = () => {
  const ref = useRef<THREE.Points>(null);
  const camera = useThree((s) => s.camera);
  const puff = useMemo(getPuff, []);
  const [base, pos] = useMemo(() => {
    const f = (i: number, k: number) => (((i + 1) * k) % 1) - 0.5; // düşük tutarsızlıklı dağılım
    const base = Float32Array.from({ length: MOTES * 3 }, (_, n) => {
      const i = Math.floor(n / 3);
      return [
        f(i, 0.7548777) * 1.5,
        0.36 + f(i, 0.5698403) * 0.66,
        0.12 + f(i, 0.4301597) * 0.6,
      ][n % 3];
    });
    return [base, base.slice()];
  }, []);
  useLayoutEffect(() => {
    ref.current?.layers.set(DUST_LAYER);
    camera.layers.enable(DUST_LAYER);
  }, [camera]);
  useFrame((state) => {
    const attr = ref.current?.geometry.attributes.position;
    if (!attr) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < MOTES; i++)
      attr.setXYZ(
        i,
        base[i * 3] + Math.sin(t * 0.11 + i) * 0.03,
        base[i * 3 + 1] + Math.sin(t * 0.17 + i * 1.7) * 0.022,
        base[i * 3 + 2] + Math.cos(t * 0.09 + i * 2.3) * 0.03,
      );
    attr.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={puff}
        color="#dff5e6"
        size={0.0034}
        transparent
        opacity={0.3}
        depthWrite={false}
      />
    </points>
  );
};
