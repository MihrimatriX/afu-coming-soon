"use client";

import { useEffect, useState, type FC, type ReactNode } from "react";

// Fıçı (barrel) bükülme haritası: R/G kanalları her pikselin x/y kaymasını taşır.
// 128 = kayma yok; merkeze yakın pikseller içeri doğru örneklenir → merkez büyür, kenar sıkışır.
const buildBulgeMap = (size = 128): string => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = (x / (size - 1)) * 2 - 1;
      const cy = (y / (size - 1)) * 2 - 1;
      const falloff = Math.max(0, 1 - (cx * cx + cy * cy));
      const i = (y * size + x) * 4;
      img.data[i] = 128 - 127 * cx * falloff;
      img.data[i + 1] = 128 - 127 * cy * falloff;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
};

// Harita hazır olana kadar filtre uygulanmaz; yoksa ilk karede içerik kayar.
export const CrtTube: FC<{ className?: string; children: ReactNode }> = ({
  className,
  children,
}) => {
  const [map, setMap] = useState("");
  useEffect(() => setMap(buildBulgeMap()), []);

  return (
    <>
      {map && (
        <svg
          width="0"
          height="0"
          style={{ position: "absolute" }}
          aria-hidden="true"
        >
          <filter
            id="crt-bulge"
            x="0"
            y="0"
            width="1"
            height="1"
            primitiveUnits="objectBoundingBox"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={map}
              x="0"
              y="0"
              width="1"
              height="1"
              preserveAspectRatio="none"
              result="map"
            />
            {/* ponytail: bükülme miktarı; 0.05 hafif, 0.12 belirgin */}
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale="0.08"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      <div
        className={className}
        style={map ? { filter: "url(#crt-bulge)" } : undefined}
      >
        {children}
      </div>
    </>
  );
};

// Tüp üstündeki katmanlar; sıra = çizim sırası
const LAYERS = [
  "screenFlicker",
  "scanlines",
  "crtOverlay",
  "radialGradient",
  "screenNoise",
  "chromaticAberration",
  "colorBleeding",
  "horizontalDistortion",
  "refreshBar",
  "crtVignette",
] as const;

export const ScreenEffects = () => (
  <>
    {LAYERS.map((k) => (
      <div key={k} className={k} aria-hidden="true" />
    ))}
    <style jsx>{`
      .screenFlicker {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 100;
        background: rgba(18, 16, 16, 0.12);
        animation: crt-flicker 0.15s infinite;
        will-change: opacity;
      }

      .scanlines {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(
          to bottom,
          rgba(255, 255, 255, 0) 0%,
          rgba(255, 255, 255, 0) 50%,
          rgba(0, 0, 0, 0.25) 50%,
          rgba(0, 0, 0, 0.25) 100%
        );
        background-size: 100% 3px;
        pointer-events: none;
        z-index: 50;
        animation: scanline-move 8s linear infinite;
        mix-blend-mode: multiply;
        will-change: background-position;
        transform: translateZ(0);
      }

      @keyframes scanline-move {
        0% {
          background-position: 0 0;
        }

        100% {
          background-position: 0 4px;
        }
      }

      .crtOverlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 40;
        pointer-events: none;
        box-shadow: inset 0 0 8rem rgba(0, 0, 0, 0.5);
        background: radial-gradient(
          circle,
          rgba(18, 16, 16, 0) 60%,
          rgba(0, 0, 0, 0.3) 100%
        );
        mix-blend-mode: multiply;
      }

      .radialGradient {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 0;
        background: radial-gradient(
          circle at center,
          transparent 0%,
          rgba(0, 0, 0, 0.08) 100%
        );
      }

      .screenNoise {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 60;
        opacity: 0.03;
        background-image:
          repeating-linear-gradient(
            0deg,
            rgba(0, 0, 0, 0.1),
            rgba(0, 0, 0, 0.1) 1px,
            transparent 1px,
            transparent 2px
          ),
          repeating-linear-gradient(
            90deg,
            rgba(0, 0, 0, 0.1),
            rgba(0, 0, 0, 0.1) 1px,
            transparent 1px,
            transparent 2px
          );
        background-size: 4px 4px;
        animation: noise 0.5s steps(8) infinite;
        mix-blend-mode: overlay;
        will-change: background-position;
        transform: translateZ(0);
      }

      @keyframes noise {
        0% {
          background-position: 0 0;
        }
        10% {
          background-position: -2% -1%;
        }
        20% {
          background-position: 1% 2%;
        }
        30% {
          background-position: -1% 1%;
        }
        40% {
          background-position: 2% -2%;
        }
        50% {
          background-position: -2% 2%;
        }
        60% {
          background-position: 1% -1%;
        }
        70% {
          background-position: -1% -2%;
        }
        80% {
          background-position: 2% 1%;
        }
        90% {
          background-position: -2% -1%;
        }
        100% {
          background-position: 0 0;
        }
      }

      .chromaticAberration {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 45;
        background:
          linear-gradient(to right, rgba(255, 0, 0, 0.02) 0%, transparent 50%),
          linear-gradient(to left, rgba(0, 0, 255, 0.02) 0%, transparent 50%);
        mix-blend-mode: screen;
        animation: chromatic-shift 3s ease-in-out infinite;
        will-change: opacity, filter;
        transform: translateZ(0);
      }

      @keyframes chromatic-shift {
        0%,
        100% {
          opacity: 1;
          filter: hue-rotate(0deg);
        }
        25% {
          opacity: 1.02;
          filter: hue-rotate(5deg);
        }
        50% {
          opacity: 1;
          filter: hue-rotate(0deg);
        }
        75% {
          opacity: 0.98;
          filter: hue-rotate(-5deg);
        }
      }

      .colorBleeding {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 35;
        background:
          radial-gradient(
            ellipse at top,
            rgba(255, 0, 0, 0.03) 0%,
            transparent 50%
          ),
          radial-gradient(
            ellipse at bottom,
            rgba(0, 0, 255, 0.03) 0%,
            transparent 50%
          );
        mix-blend-mode: screen;
        animation: color-bleed 4s ease-in-out infinite;
        will-change: opacity;
      }

      @keyframes color-bleed {
        0%,
        100% {
          opacity: 0.5;
          transform: scale(1);
        }
        50% {
          opacity: 0.8;
          transform: scale(1.05);
        }
      }

      .horizontalDistortion {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 55;
        background: repeating-linear-gradient(
          0deg,
          transparent,
          transparent 2px,
          rgba(0, 0, 0, 0.03) 2px,
          rgba(0, 0, 0, 0.03) 4px
        );
        animation: horizontal-distort 2s ease-in-out infinite;
        mix-blend-mode: multiply;
        will-change: opacity;
        transform: translateZ(0);
      }

      @keyframes horizontal-distort {
        0%,
        100% {
          opacity: 1;
        }
        25% {
          opacity: 0.98;
        }
        50% {
          opacity: 1;
        }
        75% {
          opacity: 0.99;
        }
      }

      .crtVignette {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 30;
        background: radial-gradient(
          ellipse at center,
          transparent 0%,
          transparent 30%,
          rgba(0, 0, 0, 0.15) 60%,
          rgba(0, 0, 0, 0.4) 100%
        );
        mix-blend-mode: multiply;
        animation: vignettePulse 4s ease-in-out infinite;
        will-change: opacity;
      }

      @keyframes vignettePulse {
        0%,
        100% {
          opacity: 0.6;
          filter: brightness(0.95);
        }
        50% {
          opacity: 0.8;
          filter: brightness(0.9);
        }
      }

      /* Rastgele parlaklık titremesi: koyu katmanın opaklığı 0.15s'de bir zıplar */
      @keyframes crt-flicker {
        0% {
          opacity: 0.28;
        }
        10% {
          opacity: 0.23;
        }
        20% {
          opacity: 0.66;
        }
        30% {
          opacity: 0.2;
        }
        40% {
          opacity: 0.54;
        }
        50% {
          opacity: 0.15;
        }
        60% {
          opacity: 0.72;
        }
        70% {
          opacity: 0.35;
        }
        80% {
          opacity: 0.81;
        }
        90% {
          opacity: 0.4;
        }
        100% {
          opacity: 0.25;
        }
      }

      /* Yukarıdan aşağı kayan tazeleme bandı */
      .refreshBar {
        position: absolute;
        left: 0;
        right: 0;
        top: -20%;
        height: 20%;
        pointer-events: none;
        z-index: 90;
        background: linear-gradient(
          to bottom,
          transparent,
          rgba(74, 222, 128, 0.06) 50%,
          transparent
        );
        animation: refresh-roll 7s linear infinite;
      }

      @keyframes refresh-roll {
        to {
          transform: translateY(600%);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .screenFlicker,
        .refreshBar {
          animation: none;
        }
      }
    `}</style>
  </>
);
