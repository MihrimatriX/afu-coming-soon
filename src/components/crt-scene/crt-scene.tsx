"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, PerformanceMonitor } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
  Noise,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { bootProgress } from "@/components/boot-progress";
import { Icon } from "@/components/icon";
import { useFluorescentHum } from "@/hooks/use-fluorescent-hum";
import type { ScreenLink, ScreenText } from "./crt-screen";
import { TouchHand } from "./hand";
import { getHand } from "./hand-geometry";
import { Monitor } from "./monitor";
import {
  Book,
  Books,
  Cable,
  Cactus,
  Cassette,
  Floppy,
  Keyboard,
  MouseAndPad,
  Mug,
  Notepad,
  Pencil,
  Pushable,
  Rubik,
  Shelf,
  Strip,
} from "./props";
import {
  Calculator,
  DustMotes,
  Eraser,
  PaperClip,
  PenCup,
} from "./desk-extras";
import { LavaLamp } from "./lava-lamp";
import * as tex from "./textures";
import { crt, shock, SHOCK_TIME } from "./touch";
import { DeskReflection } from "./desk-reflection";
import { EnvLights } from "./env-lights";
import { loadLtc } from "./ltc";
import {
  Calendar,
  Clock,
  Desk,
  Fluorescent,
  Outlet,
  Photos,
  Wall,
  WALL_Z,
} from "./room";

// ekran ışığının (RectAreaLight) LTC tabloları: paket çalışır çalışmaz indirmeye başla
const ltcReady = loadLtc();

// Kütüphane içinden gelen, projeden düzeltilemeyen iki zararsız uyarı susturulur:
// Clock: R3F, createStore içinde new THREE.Clock() çağırıyor (9.8.2'de hâlâ öyle).
// X4122: Windows'ta D3D derleyicisi, three'ün PMREM shader'ındaki 256 örnekli döngüyü açarken yuvarlama bildiriyor.
// ponytail: mesaj metnine bağlı; R3F Timer'a geçince Clock kısmı silinmeli.
const THREE_NOISE = /Clock: This module has been deprecated|warning X4122/;
THREE.setConsoleFunction((type, message, ...params) => {
  if (type === "warn" && THREE_NOISE.test(message + String(params[0]))) return;
  console[type](message, ...params);
});

// bu paket indi ve çalıştı: yükleme ekranına haber ver
bootProgress.set({ kernel: true });

// Sahnenin kullandığı bütün dokular; önceden, kareler arasında tek tek üretilir
const TEXTURES: (() => unknown)[] = [
  tex.getWood,
  tex.getWall,
  tex.getCalendar,
  tex.getGrain,
  () => tex.getPlate("AFU-80"),
  tex.getPages,
  tex.getPad,
  tex.getNotepad,
  tex.getKeyFaces,
  tex.getKeyboardPrint,
  tex.getControlPrint,
  tex.getModelPrint,
  tex.getClock,
  tex.getCalcFace,
  tex.getCalcLegends,
  tex.getEraser,
  tex.getRuler,
  () => tex.getPhoto("sunset"),
  () => tex.getPhoto("render"),
  tex.getCoffee,
  tex.getCloth,
  tex.getPuff,
  tex.getSkin,
  tex.getFlannel,
  getHand, // elin geometrisi de burada hazırlanır: ilk kareyi bekletmesin
  tex.getMugLabel,
  tex.getCassette,
  tex.getStrip,
  ...[
    "COMPUTER GRAPHICS",
    "PASCAL",
    "ALGORITHMS",
    "THE C LANGUAGE",
    "UNIX",
    "ASSEMBLER",
    "BASIC",
    "FORTRAN 77",
    "ELECTRONICS",
    "NETWORKS",
  ].map((s) => () => tex.getSpine(s)),
  () => tex.getCover("PASCAL"),
  () => tex.getFloppy("blue"),
  () => tex.getFloppy("black"),
];
const nextFrame = () =>
  new Promise<void>((r) => requestAnimationFrame(() => r()));

const LOOK = new THREE.Vector3(0, 0.27, -0.05);

// Kamera sabit ve karşıdan bakar. Dar pencerelerde sahne kadraja sığsın diye geri çekilir.
const Rig: FC = () => {
  const { camera, size } = useThree();
  const base = useMemo(() => new THREE.Vector3(), []);
  useLayoutEffect(() => {
    const k = Math.max(1, 1.5 / (size.width / size.height));
    base.set(0, 0.42 * k, 1.1 * k);
    camera.position.copy(base);
    camera.lookAt(LOOK);
  }, [camera, size.width, size.height, base]);
  // çarpılınca kamera sarsılır
  useFrame(() => {
    const a = shock.t > 0 ? 0.005 * (shock.t / SHOCK_TIME) : 0;
    if (!a && camera.position.equals(base)) return;
    camera.position.set(
      base.x + (Math.random() - 0.5) * a,
      base.y + (Math.random() - 0.5) * a,
      base.z,
    );
    camera.lookAt(LOOK);
  });
  return null;
};

// Shader'ları arka planda, paralel derle (KHR_parallel_shader_compile). Bitene kadar sahne çizilmez;
// yoksa ilk kare hepsini tek seferde ister ve sayfa saniyelerce donar.
const Warmup: FC<{ onDone: () => void }> = ({ onDone }) => {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let alive = true;
    const report = () => {
      const progs = gl.info.programs ?? [];
      const ready = progs.filter(
        (p) =>
          (p as unknown as { isReady?: () => boolean }).isReady?.() ?? true,
      ).length;
      bootProgress.set({ shaders: [ready, Math.max(1, progs.length)] });
    };
    const timer = setInterval(report, 100);
    // Efekt katmanı sahneyi ekran dışı bir tampona çizer; three.js tampon için ton eşleme/renk uzayı
    // farklı olan shader varyantı kullanır. Aynı varyant derlensin diye derleme sırasında bir tampon bağlı.
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(rt);
    const compiling = gl.compileAsync(scene, camera); // derleme isteği burada, senkron verilir
    gl.setRenderTarget(prev);
    compiling
      .catch(() => undefined)
      .then(() => {
        clearInterval(timer);
        rt.dispose();
        if (!alive) return;
        const n = Math.max(1, gl.info.programs?.length ?? 1);
        bootProgress.set({ shaders: [n, n] });
        onDone();
      });
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [gl, scene, camera, onDone]);
  return null;
};

// Birkaç kare çizildikten sonra (son efekt shader'ları da derlenmiş olur) yükleme ekranını kapat
const ReadyAfterFrames: FC = () => {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 4) bootProgress.set({ ready: true });
  });
  return null;
};

// Çocuk mesh'lerin hepsi gölge düşürür ve gölge alır (userData.noShadow hariç)
const Shadowed: FC<{ children: ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !m.userData.noShadow) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
};

// Ekranın yeşil ışığı: monitörün önündeki eşyaları ve masayı hafifçe boyar
const ScreenGlow: FC = () => {
  const back = useRef<THREE.RectAreaLight>(null);
  const front = useRef<THREE.RectAreaLight>(null);
  useFrame((state) => {
    // ekran kapalıyken ışığı da söner
    const k = (1 + Math.sin(state.clock.elapsedTime * 47) * 0.05) * crt.boot;
    if (back.current) back.current.intensity = 0.8 * k;
    if (front.current) front.current.intensity = 1.3 * k;
  });
  return (
    <>
      {/* çerçeveye vuran ışık: alan ışığı -z yönüne bakar, yani monitörün kendisine */}
      <rectAreaLight
        ref={back}
        position={[0, 0.371, -0.035]}
        width={0.54}
        height={0.41}
        color="#4ade80"
        intensity={0.8}
      />
      {/* masaya, klavyeye ve ele vuran ışık */}
      <rectAreaLight
        ref={front}
        position={[0, 0.371, -0.06]}
        rotation={[0, Math.PI, 0]}
        width={0.54}
        height={0.41}
        color="#4ade80"
        intensity={1.3}
      />
    </>
  );
};

// postprocessing, gl.autoClear'ı kapatır. ContactShadows kendi tamponunu temizlemeden çizdiği için
// önceki karelerin gölgesi silinmiyor, hareket eden el ve eşyalar masada iz bırakıyordu.
// Temas gölgesi (öncelik 0) çizilirken temizlemeyi aç, efekt katmanından (öncelik 1) önce kapat.
const ClearContactShadows: FC = () => {
  const gl = useThree((s) => s.gl);
  useFrame(() => void (gl.autoClear = true), -1);
  useFrame(() => void (gl.autoClear = false), 0.5);
  return null;
};

const KEYBOARD_COIL: [number, number] = [0.09, 0.62];
const KEYBOARD_CABLE: [number, number, number][] = [
  [0, 0.01, 0.05],
  [0.03, 0.004, -0.05],
  [0.15, 0.004, -0.16],
  [0.21, 0.004, -0.3],
  [0.19, 0.004, -0.45],
];
const MOUSE_CABLE: [number, number, number][] = [
  [0.277, 0.008, 0.084],
  [0.27, 0.004, 0.03],
  [0.24, 0.004, -0.03],
  [0.22, 0.004, -0.14],
  [0.24, 0.004, -0.3],
  [0.2, 0.004, -0.46],
];
const POWER_CABLE: [number, number, number][] = [
  [0, 0.15, -0.66],
  [0, 0.02, -0.685],
  [0.12, 0.004, -0.62],
  [0.28, 0.02, -0.52],
];
// priz duvarda masanın biraz üstünde: kablo şeritten duvara, oradan yukarı alt yuvaya
const OUTLET_CABLE: [number, number, number][] = [
  [0.58, 0.02, -0.54],
  [0.6, 0.02, -0.64],
  [0.62, 0.07, -0.688],
  [0.62, 0.2, -0.688],
];

const Scene: FC<{
  links: ScreenLink[];
  text: ScreenText;
  onCompiled: () => void;
}> = ({ links, text, onCompiled }) => {
  // Zayıf GPU: kare hızı birkaç saniye boyunca alt sınırın altında kalırsa kalite bir kez düşürülür
  // (piksel oranı 1, daha küçük temas gölgesi, daha az MSAA). Geri yükseltilmez; gidip gelmek her
  // seferinde efekt shader'larını yeniden derletip takılma yaratırdı.
  const [low, setLow] = useState(false);
  const desk = useRef<THREE.Group>(null);
  const setDpr = useThree((s) => s.setDpr);
  const onDecline = useMemo(
    () => () => {
      setDpr(1);
      setLow(true);
    },
    [setDpr],
  );

  return (
    <>
      <PerformanceMonitor onDecline={onDecline} flipflops={1} />
      <color attach="background" args={["#050505"]} />
      <Rig />
      <hemisphereLight args={["#9fb8a8", "#1a1008", 0.14]} />
      <ScreenGlow />
      <Fluorescent />

      {/* yansımalar: gerçek HDR yerine kod ile kurulan ışık levhaları (floresan + hafif dolgu) */}
      <EnvLights />

      <Wall />
      <Calendar />
      <Photos />
      <Outlet position={[0.62, 0.23, WALL_Z + 0.005]} />

      <DustMotes />

      <Shadowed>
        <Desk ref={desk} />
        <Clock position={[0.645, 0.475, WALL_Z]} />
        <Monitor links={links} text={text} position={[0, 0.336, -0.07]} />
        <Keyboard position={[0, 0.0185, 0.13]} />
        <MouseAndPad position={[0.27, 0, 0.11]} />
        <Pushable x={-0.25} z={0.03} r={0.048} h={0.094} mass={1.2}>
          <Mug />
        </Pushable>
        <Books position={[-0.48, 0, -0.33]} />
        <Shelf position={[-0.76, 0, -0.49]} />
        {/* sağ arka: iki kitap, üstünde kaktüs */}
        <Book
          position={[0.48, 0.016, -0.3]}
          rotY={-0.08}
          size={[0.21, 0.032, 0.15]}
          cover="#1f3a5a"
          spine="ELECTRONICS"
        />
        <Book
          position={[0.475, 0.045, -0.303]}
          rotY={0.06}
          size={[0.19, 0.026, 0.135]}
          cover="#7a2e3a"
          spine="NETWORKS"
        />
        <Cactus position={[0.47, 0.058, -0.31]} />
        <Pushable x={0.47} z={0.03} rot={0.5} r={0.04} h={0.056} mass={0.5}>
          <Rubik />
        </Pushable>
        <Pushable x={-0.35} z={0.16} rot={0.14} r={0.1} h={0.02} mass={1.6}>
          <Notepad />
        </Pushable>
        <Pushable x={-0.15} z={0.25} rot={0.5} r={0.06} h={0.01} mass={0.25}>
          <Pencil />
        </Pushable>
        <Pushable x={0.39} z={-0.12} rot={-0.3} r={0.05} h={0.007} mass={0.4}>
          <Floppy kind="blue" />
        </Pushable>
        <Pushable
          x={0.395}
          z={-0.12}
          y={0.0033}
          rot={0.25}
          r={0.05}
          h={0.007}
          mass={0.4}
          layer={1}
        >
          <Floppy kind="black" />
        </Pushable>
        <Pushable x={0.32} z={-0.005} rot={0.3} r={0.055} h={0.009} mass={0.5}>
          <Cassette />
        </Pushable>
        <LavaLamp position={[0.72, 0, -0.36]} />
        <Pushable x={-0.565} z={-0.13} rot={0.4} r={0.036} h={0.1} mass={1.4}>
          <PenCup />
        </Pushable>
        <Pushable x={-0.525} z={0.03} rot={0.22} r={0.055} h={0.014} mass={0.9}>
          <Calculator />
        </Pushable>
        <Pushable
          x={-0.215}
          z={0.155}
          rot={-0.5}
          r={0.018}
          h={0.012}
          mass={0.3}
        >
          <Eraser />
        </Pushable>
        <Pushable
          x={-0.375}
          z={-0.085}
          rot={0.7}
          r={0.014}
          h={0.003}
          mass={0.2}
        >
          <PaperClip />
        </Pushable>
        <Pushable
          x={-0.415}
          z={-0.12}
          rot={-0.4}
          r={0.014}
          h={0.003}
          mass={0.2}
        >
          <PaperClip color="#c8452f" />
        </Pushable>
        <Strip position={[0.46, 0, -0.5]} rotY={-0.06} />
        <Cable points={KEYBOARD_CABLE} coil={KEYBOARD_COIL} />
        <Cable points={MOUSE_CABLE} />
        <Cable points={POWER_CABLE} radius={0.0026} />
        <Cable points={OUTLET_CABLE} radius={0.0026} />
        <TouchHand />
      </Shadowed>

      {/* eşyaların altındaki yumuşak temas gölgesi (ışık haritası gölgesine ek) */}
      <ContactShadows
        position={[0, 0.0006, -0.1]}
        opacity={0.55}
        scale={[1.6, 1.1]}
        blur={2.4}
        far={0.3}
        resolution={low ? 512 : 1024}
        color="#000000"
      />

      <DeskReflection desk={desk} on={!low} />

      <EffectComposer multisampling={low ? 2 : 4}>
        <Bloom
          mipmapBlur
          intensity={0.4}
          luminanceThreshold={0.95}
          luminanceSmoothing={0.2}
          radius={0.6}
        />
        <Noise opacity={0.03} blendFunction={BlendFunction.SOFT_LIGHT} />
        <Vignette offset={0.3} darkness={0.58} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
      <ClearContactShadows />
      <Warmup onDone={onCompiled} />
      <ReadyAfterFrames />
    </>
  );
};

export const CrtScene: FC<{ links: ScreenLink[]; text: ScreenText }> = ({
  links,
  text,
}) => {
  const hum = useFluorescentHum();
  const [texturesReady, setTexturesReady] = useState(false);
  const [live, setLive] = useState(false);
  const onCompiled = useMemo(() => () => setLive(true), []);

  // dokular: her biri ayrı bir karede üretilir, yükleme ekranı akıcı kalır
  useEffect(() => {
    let alive = true;
    (async () => {
      for (let i = 0; i < TEXTURES.length; i++) {
        TEXTURES[i]();
        bootProgress.set({ textures: [i + 1, TEXTURES.length] });
        await nextFrame();
        if (!alive) return;
      }
      await ltcReady;
      if (!alive) return;
      setTexturesReady(true);
    })();
    return () => void (alive = false);
  }, []);

  // Sayfa geneli 'blur(0.2px)' filtresi canvas'ı bulanıklaştırır ve position:fixed'i bozar
  useEffect(() => {
    const prev = document.body.style.filter;
    document.body.style.filter = "none";
    return () => void (document.body.style.filter = prev);
  }, []);

  return (
    <div className="stage">
      {texturesReady && (
        <Canvas
          frameloop={live ? "always" : "never"}
          // "soft" (PCFSoftShadowMap) bu three sürümünde kaldırıldı; ilk karede sessizce PCF'ye döner ve
          // önceden derlenen bütün shader'ları geçersiz kılar. Baştan PCF veriyoruz.
          shadows="percentage"
          dpr={[1, 1.5]}
          camera={{ fov: 36, near: 0.05, far: 20, position: [0, 0.42, 1.1] }}
          gl={{ antialias: false, powerPreference: "high-performance" }}
        >
          <Scene links={links} text={text} onCompiled={onCompiled} />
        </Canvas>
      )}
      <button
        type="button"
        className="sound"
        onClick={hum.toggle}
        aria-pressed={hum.on}
      >
        <Icon name={hum.on ? "sound-on" : "sound-off"} />
        ORTAM SESİ: {hum.on ? "AÇIK" : "KAPALI"}
      </button>
      <style jsx>{`
        .stage {
          position: fixed;
          inset: 0;
          z-index: 1;
          background: #050505;
        }

        .sound {
          position: absolute;
          right: 1.25rem;
          bottom: 1.25rem;
          z-index: 5;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.45rem 0.75rem;
          border: 1px solid rgba(74, 222, 128, 0.35);
          border-radius: 4px;
          background: rgba(0, 0, 0, 0.45);
          color: #86efac;
          font:
            700 0.7rem/1 "Courier New",
            Consolas,
            monospace;
          letter-spacing: 0.12em;
          transition:
            border-color 0.2s,
            box-shadow 0.2s;
        }

        .sound:hover,
        .sound:focus-visible {
          border-color: #4ade80;
          box-shadow: 0 0 12px rgba(74, 222, 128, 0.35);
          outline: none;
        }
      `}</style>
    </div>
  );
};
