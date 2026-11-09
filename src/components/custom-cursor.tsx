"use client";

import { useEffect, useState, useRef, type FC } from "react";
import { useCursorPosition } from "@/hooks/use-cursor-position";

interface ConfettiParticle {
  id: number;
  x: number;
  y: number;
  angle: number;
  velocity: number;
  size: number;
}

export const CustomCursor: FC = () => {
  const cursorPos = useCursorPosition();
  const [isHovering, setIsHovering] = useState(false);
  const [showContextMessage, setShowContextMessage] = useState(false);
  const [confetti, setConfetti] = useState<ConfettiParticle[]>([]);
  const cursorRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (cursorRef.current) {
      cursorRef.current.style.left = `${cursorPos.x}px`;
      cursorRef.current.style.top = `${cursorPos.y}px`;
    }
  }, [cursorPos.x, cursorPos.y]);

  useEffect(() => {
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      setIsHovering(
        target.tagName === "BUTTON" ||
          target.tagName === "A" ||
          !!target.closest("button, a") ||
          window.getComputedStyle(target).cursor === "pointer",
      );
    };

    // aynı fonksiyon referansı verilmezse removeEventListener hiçbir şeyi kaldırmaz
    const handleMouseOut = () => setIsHovering(false);

    window.addEventListener("mouseover", handleMouseOver, { passive: true });
    window.addEventListener("mouseout", handleMouseOut, { passive: true });
    return () => {
      window.removeEventListener("mouseover", handleMouseOver);
      window.removeEventListener("mouseout", handleMouseOut);
    };
  }, []);

  useEffect(() => {
    let messageTimeout: NodeJS.Timeout | null = null;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();

      // Önceki animasyonu temizle
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (messageTimeout) {
        clearTimeout(messageTimeout);
      }

      // Konfeti oluştur
      const particles: ConfettiParticle[] = [];
      for (let i = 0; i < 30; i++) {
        particles.push({
          id: Date.now() + i,
          x: e.clientX,
          y: e.clientY,
          angle: (Math.PI * 2 * i) / 30 + Math.random() * 0.5,
          velocity: 2 + Math.random() * 3,
          size: 4 + Math.random() * 6,
        });
      }
      setConfetti(particles);
      setShowContextMessage(true);

      // Konfeti animasyonu
      const startTime = Date.now();
      const animate = () => {
        const elapsed = Date.now() - startTime;
        if (elapsed < 2000) {
          setConfetti((prev) => {
            if (prev.length === 0) return prev;
            return prev
              .map((p) => ({
                ...p,
                x: p.x + Math.cos(p.angle) * p.velocity * 2,
                y: p.y + Math.sin(p.angle) * p.velocity * 2 + elapsed * 0.05,
                velocity: p.velocity * 0.98,
              }))
              .filter((p) => p.velocity > 0.1);
          });
          animationFrameRef.current = requestAnimationFrame(animate);
        } else {
          setConfetti([]);
          animationFrameRef.current = null;
        }
      };
      animationFrameRef.current = requestAnimationFrame(animate);

      messageTimeout = setTimeout(() => {
        setShowContextMessage(false);
        messageTimeout = null;
      }, 4000);
    };

    window.addEventListener("contextmenu", handleContextMenu, {
      passive: false,
    });
    return () => {
      window.removeEventListener("contextmenu", handleContextMenu);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (messageTimeout) {
        clearTimeout(messageTimeout);
      }
    };
  }, []);

  return (
    <>
      {confetti.map((particle) => (
        <div
          key={particle.id}
          className="confettiParticle"
          style={{
            left: `${particle.x}px`,
            top: `${particle.y}px`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
          }}
          aria-hidden="true"
        />
      ))}
      <div
        ref={cursorRef}
        className={`customCursor ${isHovering ? "hover" : ""} light`}
        aria-hidden="true"
      >
        <div className="cursorInner">
          <div className="cursorDot" />
        </div>
      </div>
      {showContextMessage && (
        <div
          className="contextMessage"
          style={{
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y + 30}px`,
          }}
        >
          <span>
            Burayı geliştirmek için uğraşıyorum umarım kafamdaki gibi olur
          </span>
        </div>
      )}
      <style jsx>{`
        .customCursor {
          width: 20px;
          height: 20px;
          position: fixed;
          pointer-events: none;
          z-index: 99999;
          transform: translate(-50%, -50%);
          will-change: transform;
        }

        .customCursor.light {
          mix-blend-mode: normal;
        }

        .customCursor.hover {
          width: 28px;
          height: 28px;
        }

        .cursorInner {
          width: 100%;
          height: 100%;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          border: 2px solid #22c55e;
          border-radius: 50%;
          background: rgba(34, 197, 94, 0.2);
          box-shadow: 0 0 10px rgba(34, 197, 94, 0.5);
        }

        .customCursor.hover .cursorInner {
          border-width: 2.5px;
          background: rgba(34, 197, 94, 0.3);
          box-shadow: 0 0 15px rgba(34, 197, 94, 0.7);
        }

        .cursorDot {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 8px rgba(34, 197, 94, 0.8);
        }

        .confettiParticle {
          position: fixed;
          pointer-events: none;
          z-index: 100001;
          transform: translate(-50%, -50%);
          background: #22c55e;
          border-radius: 50%;
          box-shadow: 0 0 6px rgba(34, 197, 94, 0.8);
          animation: confettiFall 2s ease-out forwards;
        }

        @keyframes confettiFall {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) rotate(0deg) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(720deg) scale(0.5);
          }
        }

        .contextMessage {
          position: fixed;
          pointer-events: none;
          z-index: 100000;
          transform: translateX(-50%);
          background: rgba(17, 24, 39, 0.98);
          color: #22c55e;
          padding: 1rem 1.5rem;
          border-radius: 0.5rem;
          border: 2px solid #22c55e;
          box-shadow:
            0 0 20px rgba(34, 197, 94, 0.6),
            0 4px 12px rgba(0, 0, 0, 0.4),
            inset 0 0 20px rgba(34, 197, 94, 0.1);
          font-family: "Courier New", "Consolas", "Monaco", monospace;
          font-size: 0.875rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          max-width: 400px;
          text-align: center;
          line-height: 1.5;
          animation:
            contextFadeIn 0.3s ease-out,
            contextFadeOut 0.3s ease-in 3.7s forwards;
          text-shadow: 0 0 10px rgba(34, 197, 94, 0.5);
        }

        @keyframes contextFadeIn {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }

        @keyframes contextFadeOut {
          from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
          to {
            opacity: 0;
            transform: translateX(-50%) translateY(-10px);
          }
        }
      `}</style>
    </>
  );
};
