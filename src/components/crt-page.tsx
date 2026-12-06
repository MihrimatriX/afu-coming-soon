"use client";

import { useEffect, type FC } from "react";
import dynamic from "next/dynamic";
import { Title } from "@/components/title";
import { SubtitleContainer } from "@/components/subtitle-container";
import { SocialLinks } from "@/components/social-links";
import { ScreenEffects } from "@/components/screen-effects";
import { CrtMonitor } from "@/components/crt-monitor";
import { SystemMessage } from "@/components/system-message";
import { CustomCursor } from "@/components/custom-cursor";
import type { ScreenText } from "@/components/crt-scene/crt-screen";
import { BootScreen } from "@/components/boot-screen";
import { useScene3d } from "@/hooks/use-scene-3d";
import { fetchLtc } from "@/components/crt-scene/ltc-fetch";
import type { SocialLinkData } from "@/constants/social-links";

// Three.js paketleri ağır: yalnızca masaüstünde ve WebGL varsa yüklenir
const CrtScene = dynamic(
  () => import("@/components/crt-scene/crt-scene").then((m) => m.CrtScene),
  { ssr: false },
);

type Props = {
  text: ScreenText;
  links: SocialLinkData[];
};

// Masadaki CRT monitör sahnesi; ekrandaki metinler ve bağlantılar sayfaya göre değişir (ana sayfa, 404)
export const CrtPage: FC<Props> = ({ text, links }) => {
  // Masaüstü + WebGL: gerçek 3B sahne. Mobil ya da WebGL yoksa: CSS sürümü.
  const scene3d = useScene3d();
  // 3B paket inerken ekran ışığının tablosu da paralel insin
  useEffect(() => {
    if (scene3d) void fetchLtc().catch(() => undefined);
  }, [scene3d]);

  return (
    <>
      {/* 3B sahnede imleç gerçek bir el; yeşil halka yalnızca CSS sürümünde */}
      {scene3d !== true && <CustomCursor />}
      {scene3d && <CrtScene links={links} text={text} />}
      {/* 3B sahne hazırlanırken retro açılış ekranı; mobilde CSS ile gizli */}
      <BootScreen active={scene3d !== false} />
      {scene3d !== false && (
        // 3B sahnede içerik canvas'a çizilir; ekran okuyucular ve arama motorları için gerçek metin de sayfada durur
        <main className="sr-only">
          <h1>{text.title}</h1>
          <p>
            {text.subtitle} — {text.tagline}
          </p>
          <nav aria-label="Social media links">
            {links.map((l) => (
              <a key={l.url} href={l.url}>
                {l.label}
              </a>
            ))}
          </nav>
        </main>
      )}
      {scene3d === false && (
        <CrtMonitor>
          <ScreenEffects />
          <main className="main">
            <div className="content">
              <div className="titleSection">
                <Title>{text.title}</Title>
                <SubtitleContainer subtitle={text.subtitle} variant="name" />
                <SubtitleContainer subtitle={text.tagline} variant="terminal" />
              </div>
              <SocialLinks links={links} />
              <SystemMessage text={text.status} />
            </div>
          </main>
        </CrtMonitor>
      )}
      <style jsx>{`
        /* Açılışta tüpün tek çizgiden genişlemesi */
        @keyframes turn-on {
          0% {
            transform: scale(1, 0.002);
            filter: brightness(4);
            opacity: 0;
          }
          35% {
            transform: scale(1, 0.002);
            filter: brightness(4);
            opacity: 1;
          }
          70% {
            transform: scale(1, 1);
            filter: brightness(1.6);
          }
          100% {
            transform: scale(1, 1);
            filter: brightness(1);
          }
        }

        @media (prefers-reduced-motion: no-preference) {
          .main {
            animation: turn-on 1.4s ease-out;
          }
        }

        .main {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: safe center;
          height: 100%;
          width: 100%;
          padding: 4cqw 5cqw;
          position: relative;
          z-index: 20;
          overflow-x: hidden;
          overflow-y: auto;
        }

        .content {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 100%;
          max-width: 100%;
          text-align: center;
          position: relative;
          z-index: 20;
          gap: 0.75rem;
        }

        /* Masaüstünde ekran, monitörle birlikte küçülür (yükseklik odaklı); içerik de aynı oranda ölçeklenir.
           Tasarım ~700px genişlikteki ekran için ayarlı. Mobilde ekran tüm sayfa olduğu için ölçeklenmez. */
        @media (min-width: 641px) {
          @container (max-width: 700px) {
            .content {
              zoom: 0.92;
            }
          }

          @container (max-width: 620px) {
            .content {
              zoom: 0.86;
            }
          }

          @container (max-width: 560px) {
            .content {
              zoom: 0.78;
            }
          }

          @container (max-width: 500px) {
            .content {
              zoom: 0.7;
            }
          }

          @container (max-width: 440px) {
            .content {
              zoom: 0.63;
            }
          }
        }

        .titleSection {
          margin-bottom: 0.5rem;
        }
      `}</style>
    </>
  );
};
