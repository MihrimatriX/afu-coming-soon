"use client";

import { useMemo, useRef, type FC } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { playKnob } from "./sfx";
import { shock } from "./touch";

// Lav lambası: sahnenin tek sıcak ışığı. Şişenin içi gölgelendiricide ışın yürütmeyle çizilir;
// damlalar birbirine karışan kürelerdir (smooth-min), geometri ya da doku yoktur.
// Dokununca söner/yanar: sönünce lav soğuyup dibe çöker, yanınca ısındıkça yeniden yükselir.

const Y0 = 0.075; // şişenin altı
const Y1 = 0.262; // şişenin üstü

// Şişe yarıçapı: altta dar, üçte birinde en geniş, yukarı doğru incelir. GLSL'deki prof() ile aynı.
const profile = (y: number) => {
  const k = (y - Y0) / (Y1 - Y0);
  return (
    0.021 + 0.0195 * Math.sin(Math.PI * Math.pow(k, 0.62)) * (1 - k * 0.45)
  );
};

const VERT = /* glsl */ `
  varying vec3 vP;
  varying vec3 vCam;
  void main() {
    vP = position;
    vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uGain;
  uniform float uHeat; // 0: soğuk, lav dipte; 1: ısınmış
  varying vec3 vP;
  varying vec3 vCam;
  const float Y0 = ${Y0.toFixed(4)};
  const float Y1 = ${Y1.toFixed(4)};

  float prof(float y) {
    float k = clamp((y - Y0) / (Y1 - Y0), 0.0, 1.0);
    return 0.021 + 0.0195 * sin(3.14159 * pow(k, 0.62)) * (1.0 - k * 0.45);
  }
  float smin(float a, float b) {
    float h = max(0.016 - abs(a - b), 0.0) / 0.016;
    return min(a, b) - h * h * 0.004;
  }
  float lava(vec3 p) {
    // dipteki ve tepedeki birikinti
    // soğuyunca bütün mum dibe iner: birikinti kabarır, tepedeki yukarı çekilip kaybolur
    float cold = 1.0 - uHeat;
    float d = length((p - vec3(0.0, Y0 - 0.004, 0.0)) * vec3(1.0, 1.5 - 0.65 * cold, 1.0)) - 0.025 - 0.009 * cold;
    d = smin(d, length((p - vec3(0.0, Y1 + 0.006 + 0.03 * cold, 0.0)) * vec3(1.0, 1.3, 1.0)) - 0.021);
    for (int i = 0; i < 6; i++) {
      float f = float(i);
      float s = sin(uTime * (0.2 + f * 0.033) + f * 2.4);
      // damlalar sırayla ısınıp kopar
      float up = smoothstep(f * 0.1, f * 0.1 + 0.5, uHeat);
      float y = mix(Y0 + 0.004, mix(Y0 + 0.012, Y1 - 0.012, 0.5 + 0.5 * s), up);
      float r = 0.0085 + 0.0055 * fract(f * 0.618);
      float w = prof(y) * 0.38;
      vec3 c = vec3(sin(uTime * 0.27 + f * 1.9) * w, y, cos(uTime * 0.23 + f * 2.7) * w);
      // hızlıyken uzar, tepede ve dipte yuvarlanır
      float st = 1.0 - 0.3 * (1.0 - s * s);
      d = smin(d, length((p - c) * vec3(1.0, st, 1.0)) - r);
    }
    return d;
  }

  // sıcaklık: ampule yakın mum sarı, yukarıda kızıl
  vec3 heat(float y) {
    float h = clamp((y - Y0) / (Y1 - Y0), 0.0, 1.0);
    return mix(vec3(1.9, 0.78, 0.16), vec3(1.05, 0.14, 0.05), smoothstep(0.0, 0.85, h));
  }

  void main() {
    vec3 rd = normalize(vP - vCam);
    vec3 n = normalize(vec3(vP.x, 0.0, vP.z));
    float facing = clamp(-dot(rd, n), 0.0, 1.0);
    float k = (vP.y - Y0) / (Y1 - Y0);

    // sıvı: alttaki ampulden yukarı doğru sönen ışık, kenarlarda koyulaşır
    vec3 col = mix(vec3(0.62, 0.05, 0.10), vec3(0.16, 0.01, 0.07), smoothstep(0.0, 1.0, k));
    col *= 0.35 + 0.65 * facing;

    vec3 p = vP + rd * 0.0005;
    // damlaya en çok yaklaşılan nokta: ıskalayan ışınlarda kenarı bir piksel kadar yumuşatır
    float near = 1.0;
    float nearY = 0.0;
    float px = length(vP - vCam) * 0.0011;
    bool hit = false;
    for (int i = 0; i < 28; i++) {
      float d = lava(p);
      if (d < near) {
        near = d;
        nearY = p.y;
      }
      if (d < 0.0004) {
        vec2 e = vec2(0.0012, 0.0);
        vec3 g = normalize(vec3(
          lava(p + e.xyy) - lava(p - e.xyy),
          lava(p + e.yxy) - lava(p - e.yxy),
          lava(p + e.yyx) - lava(p - e.yyx)
        ));

        // ışık alttan gelir; kenarlar yarı saydam mum gibi parlar
        float below = 0.55 + 0.45 * -g.y;
        float rim = pow(1.0 - clamp(-dot(rd, g), 0.0, 1.0), 2.0);
        col = heat(p.y) * (0.42 + 0.75 * below) + vec3(0.5, 0.12, 0.03) * rim;
        hit = true;
        break;
      }
      p += rd * max(d * 0.8, 0.0008);
      if (length(p.xz) > prof(p.y) + 0.001 || p.y < Y0 - 0.001 || p.y > Y1 + 0.001) break;
    }
    if (!hit) col = mix(heat(nearY) * 0.9, col, smoothstep(0.0004, 0.0004 + px, near));
    // camın kenarında ince ışık çizgisi
    col += vec3(0.5, 0.22, 0.14) * pow(1.0 - facing, 5.0) * 0.6;
    gl_FragColor = vec4(col * uGain, 1.0);
  }
`;

const lathe = (pts: [number, number][]) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    64,
  );

export const LavaLamp: FC<{ position: [number, number, number] }> = ({
  position,
}) => {
  const light = useRef<THREE.PointLight>(null);
  const glass = useRef<THREE.ShaderMaterial>(null);
  const button = useRef<THREE.Mesh>(null);
  // time: lavın kendi saati (soğukken yavaşlar), gain: ampul, heat: mumun sıcaklığı
  const lamp = useRef({ on: true, time: 40, gain: 1, heat: 1, dip: 0 });
  const uniforms = useMemo(
    () => ({
      uTime: { value: 40 },
      uGain: { value: 1 },
      uHeat: { value: 1 },
    }),
    [],
  );
  const [bottle, base, cap] = useMemo(
    () => [
      lathe(
        Array.from({ length: 41 }, (_, i) => {
          const y = Y0 + ((Y1 - Y0) * i) / 40;
          return [profile(y), y];
        }),
      ),
      // kum saati biçimli metal ayak
      lathe([
        [0, 0],
        [0.043, 0],
        [0.044, 0.003],
        [0.041, 0.008],
        [0.025, 0.036],
        [0.0235, 0.041],
        [0.025, 0.046],
        [0.033, 0.074],
        [0.034, 0.08],
        [0.0325, 0.084],
        [0.027, 0.084],
      ]),
      lathe([
        [0.0225, 0.256],
        [0.0235, 0.257],
        [0.0235, 0.262],
        [0.0165, 0.297],
        [0.015, 0.3],
        [0, 0.3],
      ]),
    ],
    [],
  );
  useFrame((_, rawDt) => {
    const l = lamp.current;
    const dt = Math.min(rawDt, 0.05);
    l.gain += ((l.on ? 1 : 0) - l.gain) * (1 - Math.exp(-dt * 5));
    l.heat = THREE.MathUtils.clamp(l.heat + (l.on ? dt / 8 : -dt / 6), 0, 1);
    l.time += dt * (0.15 + 0.85 * l.heat);
    l.dip = Math.max(0, l.dip - dt * 5);
    if (button.current) button.current.position.z = 0.0392 - l.dip * 0.0016;
    // çarpılmada şebeke dalgalanır, bu lamba da titrer
    const k = l.gain * (shock.t > 0 ? 0.25 + Math.random() * 0.9 : 1);
    // R3F uniforms nesnesini kopyalar: değerler materyalin kendi uniform'larına yazılmalı
    const u = glass.current?.uniforms;
    if (u) {
      u.uTime.value = l.time;
      u.uHeat.value = THREE.MathUtils.smoothstep(l.heat, 0, 1);
      u.uGain.value = 0.045 + 0.955 * k; // sönükken bile odanın ışığıyla seçilir
    }
    if (light.current) light.current.intensity = 0.09 * k;
  });
  const metal = { color: "#c9b79a", metalness: 0.75, roughness: 0.32 };
  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        lamp.current.on = !lamp.current.on;
        lamp.current.dip = 1;
        playKnob();
      }}
    >
      <mesh geometry={base}>
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh geometry={cap}>
        <meshStandardMaterial {...metal} />
      </mesh>
      {/* ayaktaki düğme */}
      <mesh
        ref={button}
        position={[0, 0.014, 0.0392]}
        rotation={[Math.PI / 2 - 0.55, 0, 0]}
      >
        <cylinderGeometry args={[0.0042, 0.0046, 0.004, 24]} />
        <meshStandardMaterial color="#2a2320" roughness={0.45} />
      </mesh>
      <mesh geometry={bottle} userData={{ noShadow: true }}>
        <shaderMaterial
          ref={glass}
          uniforms={uniforms}
          vertexShader={VERT}
          fragmentShader={FRAG}
          toneMapped={false}
        />
      </mesh>
      {/* camın yansıması: ekrandaki camla aynı yöntem */}
      <mesh
        geometry={bottle}
        scale={[1.015, 1, 1.015]}
        raycast={() => null}
        userData={{ noShadow: true }}
      >
        <meshPhysicalMaterial
          color="#000000"
          roughness={0.04}
          metalness={0}
          envMapIntensity={1.8}
          blending={THREE.AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
      <pointLight
        ref={light}
        position={[0, 0.17, 0.02]}
        color="#ff6a2c"
        intensity={0.09}
        distance={1.6}
        decay={2}
      />
    </group>
  );
};
