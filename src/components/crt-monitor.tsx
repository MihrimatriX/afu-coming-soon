import type { ReactNode } from "react";
import { CrtTube } from "@/components/screen-effects";

// WebGL yoksa (mobil dahil) gösterilen CSS monitör; içerik bükülmüş tüpün içinde
export const CrtMonitor = ({ children }: { children: ReactNode }) => (
  <div className="scene">
    <div className="rig">
      <div className="front">
        <div className="bezel">
          <div className="screen">
            <CrtTube className="tube">{children}</CrtTube>
          </div>
        </div>
        <div className="chin" aria-hidden="true">
          <span className="badge">AFU-80</span>
          <span className="grille" />
          <span className="panel">
            <span className="knob" />
            <span className="knob" />
            <span className="power" />
            <span className="led" />
          </span>
        </div>
      </div>
    </div>
    <style jsx>{`
      /* WebGL yoksa gösterilen düz CRT: monitörün yalnızca ön yüzü, ortada */
      .scene {
        display: flex;
        --sw: min(calc(100vw - 8rem), calc(43vh * 4 / 3));
        align-items: center;
        justify-content: center;
        position: relative;
        min-height: 100vh;
        padding: 0 1rem;
        background: radial-gradient(
          ellipse at 50% 40%,
          #1c211d 0%,
          #0a0a0a 65%
        );
      }

      /* Ölçüler ekran genişliğinden (--sw) türetilir */
      .rig {
        /* Plastik dokusu: çok hafif gren */
        --grain: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27180%27 height=%27180%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.85%27 numOctaves=%272%27 stitchTiles=%27stitch%27/%3E%3CfeColorMatrix values=%270 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .1 0%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E");
        position: relative;
      }

      /* ---------- Ön yüz ---------- */
      .front {
        --fp: clamp(0.8rem, 2vw, 1.5rem);
        position: relative;
        padding: var(--fp) var(--fp) 0;
        border-radius: 0.9rem 0.9rem 0.6rem 0.6rem;
        background:
          var(--grain),
          linear-gradient(180deg, #e9e2cf 0%, #ddd4bd 50%, #cdc3a9 100%);
        /* Yuvarlatılmış plastik kenarlar: üst ve sol ışık alır */
        box-shadow:
          inset 0 2px 1px rgba(255, 255, 255, 0.85),
          inset 0 -2px 1px rgba(0, 0, 0, 0.18),
          inset 3px 0 3px -1px rgba(255, 255, 255, 0.35),
          inset -3px 0 3px -1px rgba(0, 0, 0, 0.1),
          inset 0 0 0 1px rgba(0, 0, 0, 0.08);
      }

      /* Cama doğru eğimli çerçeve: her kenar farklı renk → köşelerde doğal eğim.
         Üst eğim gölgede, alt eğim ışık alır. İçteki siyah dolgu camın contası. */
      .bezel {
        --bw: clamp(0.8rem, 2.2vw, 1.7rem);
        padding: 4px;
        border: var(--bw) solid;
        border-color: #b2a88f #cbc2aa #efe9db #c2b9a1;
        border-radius: calc(2.4rem + var(--bw)) / calc(2.8rem + var(--bw));
        background: #0a0a0a;
        box-shadow:
          0 -1px 0 rgba(0, 0, 0, 0.18),
          0 1px 0 rgba(255, 255, 255, 0.8);
      }

      /* 4:3 tüp; içerik bu kutunun genişliğine göre ölçeklenir (cqw) */
      .screen {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        container-type: inline-size;
        width: var(--sw);
        aspect-ratio: 4 / 3;
        border-radius: 2.2rem / 2.6rem;
        background: radial-gradient(
          ellipse at center,
          #0c2414 0%,
          #040a06 70%,
          #010201 100%
        );
        /* Fosforun ışığı çerçevenin iç eğimine vurur */
        box-shadow:
          0 0 0 1px #000,
          0 0 28px 6px rgba(74, 222, 128, 0.12);
      }

      /* Cam: pencere yansıması, sol üstten genel parlaklık, kenarlara doğru kararma */
      .screen::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 200;
        pointer-events: none;
        border-radius: inherit;
        background:
          radial-gradient(
            ellipse 55% 30% at 28% 6%,
            rgba(255, 255, 255, 0.16),
            transparent 70%
          ),
          linear-gradient(
            160deg,
            rgba(255, 255, 255, 0.05) 0%,
            transparent 35%
          ),
          radial-gradient(
            ellipse 25% 12% at 82% 92%,
            rgba(255, 255, 255, 0.035),
            transparent 70%
          ),
          radial-gradient(
            ellipse at center,
            transparent 50%,
            rgba(0, 0, 0, 0.6) 100%
          );
        box-shadow:
          inset 0 0 3rem 1rem rgba(0, 0, 0, 0.75),
          inset 0 0 0 1px rgba(255, 255, 255, 0.04);
      }

      .screen :global(.tube) {
        position: absolute;
        inset: 0;
      }

      /* Alt panel: üstünde kalıp birleşim çizgisi, tam genişlik */
      .chin {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        margin: clamp(0.6rem, 1.4vw, 1rem) calc(-1 * var(--fp)) 0;
        padding: 0.7rem calc(var(--fp) + 0.2rem) 0.9rem;
        border-top: 1px solid rgba(0, 0, 0, 0.14);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
      }

      /* Siyah marka plakası */
      .badge {
        padding: 0.3rem 0.55rem;
        border-radius: 3px;
        background: linear-gradient(180deg, #3b3833, #1d1b18);
        color: #e3dccb;
        font:
          700 0.62rem/1 "Courier New",
          Consolas,
          monospace;
        letter-spacing: 0.28em;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.18),
          0 1px 0 rgba(255, 255, 255, 0.7),
          0 -1px 0 rgba(0, 0, 0, 0.2);
      }

      /* Havalandırma yarıkları: koyu derinlik + açık alt dudak */
      .grille {
        flex: 1;
        height: 0.7rem;
        opacity: 0.55;
        background: repeating-linear-gradient(
          90deg,
          #6f6754 0 2px,
          #a39a83 2px 3px,
          transparent 3px 8px
        );
      }

      /* Düğmelerin oturduğu içe gömük panel */
      .panel {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.3rem 0.55rem;
        border-radius: 0.45rem;
        background: linear-gradient(180deg, #c3b9a0, #d6cdb6);
        box-shadow:
          inset 0 2px 3px rgba(0, 0, 0, 0.25),
          inset 0 -1px 0 rgba(255, 255, 255, 0.5),
          0 1px 0 rgba(255, 255, 255, 0.6);
      }

      /* Tırtıklı ayar düğmesi */
      .knob {
        width: 1rem;
        height: 1rem;
        border-radius: 50%;
        background:
          repeating-conic-gradient(
            rgba(0, 0, 0, 0.09) 0 6deg,
            transparent 6deg 12deg
          ),
          radial-gradient(circle at 35% 30%, #fbf8ef, #c2b8a0 70%);
        box-shadow:
          0 2px 3px rgba(0, 0, 0, 0.35),
          inset 0 -1px 1px rgba(0, 0, 0, 0.25);
      }

      .power {
        width: 1.6rem;
        height: 0.95rem;
        border-radius: 3px;
        background: linear-gradient(180deg, #f1ebdc, #cfc6ae);
        box-shadow:
          0 1px 2px rgba(0, 0, 0, 0.35),
          inset 0 1px 0 rgba(255, 255, 255, 0.9),
          inset 0 -2px 0 rgba(0, 0, 0, 0.12);
      }

      .led {
        width: 0.4rem;
        height: 0.4rem;
        border-radius: 50%;
        background: radial-gradient(circle at 40% 35%, #bbf7d0, #22c55e 60%);
        box-shadow:
          0 0 5px #4ade80,
          0 0 12px rgba(74, 222, 128, 0.55),
          inset 0 0 1px rgba(0, 0, 0, 0.4);
      }

      /* ---------- Mobil: telefonun kendisi CRT ekranı ---------- */
      /* Ön yüz tüm ekranı kaplar */
      @media (max-width: 640px) {
        .scene {
          align-items: stretch;
          min-height: 100svh;
          padding: 0;
        }

        .rig {
          width: 100%;
        }

        .front {
          --fp: 0.6rem;
          display: flex;
          flex-direction: column;
          min-height: 100svh;
          border-radius: 0;
        }

        .bezel {
          --bw: 0.7rem;
          flex: 1;
          display: flex;
          border-radius: calc(1.4rem + var(--bw)) / calc(1.8rem + var(--bw));
        }

        .screen {
          flex: 1;
          display: flex;
          width: auto;
          aspect-ratio: auto;
          border-radius: 1.4rem / 1.8rem;
        }

        /* Tüp akışa girer: içerik uzunsa ekran uzar, kısaysa ekranı doldurur */
        .screen :global(.tube) {
          position: relative;
          flex: 1;
          /* flex öğesi içeriğin min genişliğine kilitlenmesin (buton ızgarası 2 sütuna şişiriyor) */
          min-width: 0;
        }
      }
    `}</style>
  </div>
);
