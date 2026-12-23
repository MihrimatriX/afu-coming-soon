"use client";

import { useLayoutEffect, useMemo, useRef, type FC, type Ref } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { reflectOnDesk } from "./desk-reflection";
import { place, Scatter } from "./scatter";
import { getCalendar, getClock, getPhoto, getWall, getWood } from "./textures";
import { shock } from "./touch";

// Masa yüzeyi y=0. Duvar z=-0.70'te. Kamera +z tarafında.
export const WALL_Z = -0.7;

/* ---------- Masa: tahta üst, ön kenar, çekmece ---------- */
export const Desk: FC<{ ref?: Ref<THREE.Group> }> = ({ ref }) => {
  const { map, bump, edge } = useMemo(getWood, []);
  const top = {
    map,
    bumpMap: bump,
    bumpScale: 0.7,
    // pürüz dokusu ortalama ~0.55: çarpınca yine ~0.4; damarlar mat, cila parlak kalır
    roughnessMap: bump,
    roughness: 0.72,
    clearcoat: 0.75,
    clearcoatRoughness: 0.2,
    onBeforeCompile: reflectOnDesk,
  };
  const dark = { map: edge, color: "#7a5a44", roughness: 0.5, clearcoat: 0.4 };

  return (
    <group ref={ref}>
      {/* üst tabla: 4 tahta; kalın ön kenar */}
      <mesh position={[0, -0.025, -0.175]}>
        <boxGeometry args={[3.4, 0.05, 1.05]} />
        <meshPhysicalMaterial attach="material-0" map={edge} roughness={0.5} />
        <meshPhysicalMaterial attach="material-1" map={edge} roughness={0.5} />
        <meshPhysicalMaterial attach="material-2" {...top} />
        <meshPhysicalMaterial attach="material-3" map={edge} roughness={0.6} />
        <meshPhysicalMaterial
          attach="material-4"
          map={edge}
          roughness={0.45}
          clearcoat={0.5}
        />
        <meshPhysicalMaterial attach="material-5" map={edge} roughness={0.6} />
      </mesh>
      {/* etek ve çekmece */}
      <mesh position={[0, -0.105, 0.33]}>
        <boxGeometry args={[3.2, 0.11, 0.02]} />
        <meshPhysicalMaterial {...dark} />
      </mesh>
      <mesh position={[0, -0.105, 0.345]}>
        <boxGeometry args={[0.95, 0.088, 0.016]} />
        <meshPhysicalMaterial
          map={edge}
          color="#94705a"
          roughness={0.42}
          clearcoat={0.5}
        />
      </mesh>
      <mesh position={[0, -0.105, 0.362]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.0055, 0.13, 8, 20]} />
        <meshStandardMaterial color="#d8b25a" metalness={1} roughness={0.28} />
      </mesh>
      {[-0.075, 0.075].map((x) => (
        <mesh
          key={x}
          position={[x, -0.105, 0.353]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.005, 0.005, 0.014, 16]} />
          <meshStandardMaterial
            color="#c9a04a"
            metalness={1}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- Duvar ---------- */
export const Wall: FC = () => {
  const map = useMemo(getWall, []);
  return (
    <mesh position={[0, 0.7, WALL_Z]} receiveShadow>
      <planeGeometry args={[7, 3]} />
      <meshStandardMaterial map={map} roughness={0.92} />
    </mesh>
  );
};

/* ---------- Floresan lamba: armatür + tüp + alan ışığı + gölge ışığı, hepsi aynı titremeyle ---------- */
// CSS sürümündeki 9 sn'lik döngüyle aynı: uzun süre sabit, sonra balast teklemesi
export const flicker = (t: number) => {
  const k = (t % 9) / 9;
  if (k > 0.3 && k < 0.33)
    return [0.2, 0.85, 0.1][Math.min(2, Math.floor((k - 0.3) / 0.01))];
  if (k > 0.71 && k < 0.725) return 0.45;
  return 1;
};

// Armatür kadrajın hemen üstünde durur (monitörün köşelerinden tüp uçları görünmesin);
// ışıklar 0.7'de kalır, masadaki parlama ve duvardaki ışık hâlesi değişmez.
const LAMP_Y = 0.8;

export const Fluorescent: FC = () => {
  const area = useRef<THREE.RectAreaLight>(null);
  const wash = useRef<THREE.RectAreaLight>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const tube = useRef<THREE.MeshStandardMaterial>(null);
  const scene = useThree((s) => s.scene);

  useLayoutEffect(() => {
    const a = area.current;
    const s = spot.current;
    if (a) a.lookAt(0, 0, 0.1);
    wash.current?.lookAt(0, 0.7, WALL_Z - 1);
    if (s) {
      s.target.position.set(0, 0.05, -0.12);
      scene.add(s.target);
      return () => void scene.remove(s.target);
    }
  }, [scene]);

  useFrame((state) => {
    // çarpılma sırasında şebeke dalgalanır: lamba deli gibi titrer
    const f =
      shock.t > 0
        ? Math.random() < 0.45
          ? 0.12
          : 0.6 + Math.random() * 0.7
        : flicker(state.clock.elapsedTime);
    if (area.current) area.current.intensity = 1.4 * f;
    if (wash.current) wash.current.intensity = 2.4 * f;
    if (spot.current) spot.current.intensity = 3.2 * f;
    if (tube.current) tube.current.emissiveIntensity = 6 * f;
  });

  return (
    <group>
      {/* armatür */}
      <RoundedBox
        args={[1.0, 0.05, 0.09]}
        radius={0.01}
        smoothness={3}
        position={[0, LAMP_Y, WALL_Z + 0.05]}
      >
        <meshStandardMaterial
          color="#2b2d2b"
          metalness={0.6}
          roughness={0.45}
        />
      </RoundedBox>
      <mesh
        position={[0, LAMP_Y, WALL_Z + 0.115]}
        rotation={[0, 0, Math.PI / 2]}
        userData={{ noShadow: true }}
      >
        <cylinderGeometry args={[0.009, 0.009, 0.9, 24]} />
        <meshStandardMaterial
          ref={tube}
          color="#ffffff"
          emissive="#e6ffee"
          emissiveIntensity={6}
          toneMapped={false}
        />
      </mesh>
      {[-0.46, 0.46].map((x) => (
        <mesh
          key={x}
          position={[x, LAMP_Y, WALL_Z + 0.115]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.015, 0.015, 0.03, 20]} />
          <meshStandardMaterial color="#141414" roughness={0.6} />
        </mesh>
      ))}

      {/* yumuşak alan ışığı: tahtadaki uzun parlak çizgiyi ve camdaki yansımayı verir */}
      <rectAreaLight
        ref={area}
        color="#e8ffee"
        intensity={1.4}
        width={0.9}
        height={0.05}
        position={[0, 0.7, WALL_Z + 0.16]}
      />
      {/* duvara yayılan ışık: lambanın çevresini aydınlatır */}
      <rectAreaLight
        ref={wash}
        color="#dfffe8"
        intensity={2.4}
        width={0.9}
        height={0.05}
        position={[0, 0.7, WALL_Z + 0.12]}
      />
      {/* gölge düşüren ışık */}
      <spotLight
        ref={spot}
        color="#eaffef"
        position={[0.08, 0.95, 0.6]}
        angle={0.75}
        penumbra={1}
        intensity={3.2}
        distance={5}
        decay={2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
      />
    </group>
  );
};

/* ---------- Duvar takvimi: spiral ciltli, alt köşesi kıvrılmış ---------- */
const RINGS = Array.from({ length: 17 }, (_, i) =>
  place(
    [(i - 8) * 0.0094, 0.109, 0.003],
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)),
  ),
);

const calendarSheet = () => {
  const g = new THREE.PlaneGeometry(0.17, 0.22, 16, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // alt kenar duvardan hafif açık, sağ alt köşe daha çok
    const low = Math.max(0, -p.getY(i) / 0.11);
    const k = Math.max(0, p.getX(i) / 0.085 + low - 1.05);
    p.setZ(i, low * low * 0.004 + k * k * 0.016);
  }
  g.computeVertexNormals();
  return g;
};

export const Calendar: FC = () => {
  const map = useMemo(getCalendar, []);
  const sheet = useMemo(calendarSheet, []);
  return (
    <group position={[-0.64, 0.42, WALL_Z + 0.004]} rotation={[0, 0, 0.05]}>
      <mesh position={[0, 0, 0.001]} receiveShadow>
        <boxGeometry args={[0.17, 0.22, 0.002]} />
        <meshStandardMaterial color="#d9cfb2" roughness={0.9} />
      </mesh>
      <mesh geometry={sheet} position={[0, 0, 0.0024]} castShadow receiveShadow>
        <meshStandardMaterial
          map={map}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      <Scatter at={RINGS}>
        <torusGeometry args={[0.0042, 0.0007, 8, 20]} />
        <meshStandardMaterial
          color="#c9cbd0"
          metalness={0.4}
          roughness={0.35}
        />
      </Scatter>
      <mesh position={[0, 0.119, 0.006]}>
        <sphereGeometry args={[0.004, 16, 12]} />
        <meshStandardMaterial color="#8d8f93" metalness={1} roughness={0.35} />
      </mesh>
    </group>
  );
};

/* ---------- Duvara bantlanmış iki şipşak fotoğraf ---------- */
const PHOTOS = [
  { kind: "sunset", x: 0.845, y: 0.462, rot: 0.08, z: 0.001 },
  { kind: "render", x: 0.912, y: 0.402, rot: -0.11, z: 0.0026 },
] as const;

export const Photos: FC = () => {
  // kâğıt düz durmaz: ortası duvara yakın, alt ve üst uçları hafif açık
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.084, 0.1, 1, 12);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, (p.getY(i) / 0.05) ** 2 * (p.getY(i) < 0 ? 0.005 : 0.0008));
    g.computeVertexNormals();
    return g;
  }, []);
  return PHOTOS.map((f) => (
    <group
      key={f.kind}
      position={[f.x, f.y, WALL_Z + f.z]}
      rotation={[0, 0, f.rot]}
    >
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={getPhoto(f.kind)} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.05, 0.0014]} rotation={[0, 0, 0.06]}>
        <planeGeometry args={[0.034, 0.014]} />
        <meshStandardMaterial
          color="#d8c98f"
          transparent
          opacity={0.75}
          roughness={0.5}
        />
      </mesh>
    </group>
  ));
};

/* ---------- Duvar saati: gerçek saati gösterir ---------- */
const CLOCK_R = 0.09;
const clockRim = () =>
  new THREE.LatheGeometry(
    [
      [CLOCK_R, 0],
      [CLOCK_R, 0.01],
      [0.0885, 0.016],
      [0.0845, 0.0185],
      [0.081, 0.017],
      [0.0795, 0.0125],
      [0.079, 0.007],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    96,
  ).rotateX(Math.PI / 2);

// İbre: kadran merkezinden yukarı uzanan ince levha, arkaya doğru kısa kuyruk
const HANDS: {
  w: number;
  len: number;
  tail: number;
  z: number;
  color: string;
}[] = [
  { w: 0.0052, len: 0.042, tail: 0.01, z: 0.0088, color: "#1d1a15" },
  { w: 0.0036, len: 0.062, tail: 0.012, z: 0.0102, color: "#1d1a15" },
  { w: 0.0012, len: 0.066, tail: 0.018, z: 0.0116, color: "#c0392b" },
];

export const Clock: FC<{ position: [number, number, number] }> = ({
  position,
}) => {
  const face = useMemo(getClock, []);
  const rim = useMemo(clockRim, []);
  const hands = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const d = new Date();
    const m = d.getMinutes() + d.getSeconds() / 60;
    // saniye ibresi atlayarak ilerler: her saniyenin ilk 80 ms'inde bir adım
    const s = d.getSeconds() - 1 + Math.min(1, d.getMilliseconds() / 80);
    [((d.getHours() % 12) + m / 60) / 12, m / 60, s / 60].forEach((turn, i) => {
      const g = hands.current[i];
      if (g) g.rotation.z = -turn * Math.PI * 2;
    });
  });
  return (
    <group position={position}>
      <mesh geometry={rim}>
        <meshPhysicalMaterial
          color="#7a2e26"
          roughness={0.35}
          clearcoat={0.6}
        />
      </mesh>
      <mesh position={[0, 0, 0.0072]}>
        <circleGeometry args={[0.08, 64]} />
        <meshStandardMaterial map={face} roughness={0.6} />
      </mesh>
      {HANDS.map((h, i) => (
        <group key={i} ref={(g) => void (hands.current[i] = g)}>
          <mesh position={[0, (h.len - h.tail) / 2, h.z]}>
            <boxGeometry args={[h.w, h.len + h.tail, 0.0008]} />
            <meshStandardMaterial color={h.color} roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0, 0.0122]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0034, 0.0034, 0.0022, 20]} />
        <meshStandardMaterial color="#8d8f93" metalness={1} roughness={0.35} />
      </mesh>
    </group>
  );
};

/* ---------- Duvar prizi ---------- */
export const Outlet: FC<{ position: [number, number, number] }> = ({
  position,
}) => (
  <group position={position} userData={{ touch: "outlet" }}>
    <RoundedBox args={[0.075, 0.115, 0.008]} radius={0.004} smoothness={3}>
      <meshStandardMaterial color="#e2dbc6" roughness={0.6} />
    </RoundedBox>
    {[0.024, -0.024].map((y) => (
      <mesh key={y} position={[0, y, 0.0045]}>
        <circleGeometry args={[0.014, 24]} />
        <meshStandardMaterial color="#d3ccb6" roughness={0.6} />
      </mesh>
    ))}
    {[0.024, -0.024].flatMap((y) =>
      [-0.005, 0.005].map((x) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.0048]}>
          <planeGeometry args={[0.0028, 0.008]} />
          <meshBasicMaterial color="#222" />
        </mesh>
      )),
    )}
    {/* ortadaki vida */}
    <mesh position={[0, 0, 0.0042]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.0034, 0.0034, 0.0014, 20]} />
      <meshStandardMaterial color="#b9bcc1" metalness={0.35} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0, 0.00495]} rotation={[0, 0, 0.5]}>
      <planeGeometry args={[0.0056, 0.0009]} />
      <meshBasicMaterial color="#222" />
    </mesh>
    {/* alt yuvaya takılı fiş; kablosu alttan çıkar */}
    <RoundedBox
      args={[0.022, 0.021, 0.017]}
      radius={0.0035}
      smoothness={3}
      position={[0, -0.024, 0.0128]}
      castShadow
    >
      <meshStandardMaterial color="#1b1b1b" roughness={0.6} />
    </RoundedBox>
    <mesh position={[0, -0.0375, 0.0075]}>
      <cylinderGeometry args={[0.0042, 0.003, 0.012, 16]} />
      <meshStandardMaterial color="#1b1b1b" roughness={0.6} />
    </mesh>
  </group>
);
