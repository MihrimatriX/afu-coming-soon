// Glitch efektli ana başlık; ::before/::after kopyaları data-text'ten gelir
export const Title = ({ children }: { children: string }) => (
  <div className="glitchWrapper">
    <h1 className="mainTitle" data-text={children}>
      {children}
    </h1>
    <style jsx>{`
      .glitchWrapper {
        position: relative;
        display: inline-block;
        filter: none !important;
        -webkit-filter: none !important;
      }

      .mainTitle {
        font-size: clamp(2rem, 11cqw, 6.5rem);
        font-weight: 800;
        margin: 0;
        line-height: 1.1;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        position: relative;
        color: #4ade80;
        text-shadow:
          0 0 10px rgba(74, 222, 128, 0.6),
          0 0 30px rgba(34, 197, 94, 0.35);
        z-index: 1;
        user-select: none;
        font-family: "Space Grotesk", monospace;
        word-break: break-word;
        overflow-wrap: break-word;
      }

      @media (min-width: 768px) {
        .mainTitle {
          white-space: nowrap;
        }
      }

      @media (max-width: 767px) {
        .mainTitle {
          white-space: normal;
          word-break: break-word;
        }
      }

      .mainTitle::before,
      .mainTitle::after {
        content: attr(data-text);
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: transparent;
        padding: 1.5rem 2.5rem;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      @media (min-width: 768px) {
        .mainTitle::before,
        .mainTitle::after {
          white-space: nowrap;
        }
      }

      .mainTitle::before {
        left: 2px;
        text-shadow:
          -2px 0 #00ff00,
          2px 0 #ff00ff;
        clip-path: inset(0 0 0 0);
        animation: glitch-anim-1 0.3s infinite linear alternate-reverse;
        opacity: 0.8;
        z-index: -1;
      }

      .mainTitle::after {
        left: -2px;
        text-shadow:
          2px 0 #00ff00,
          -2px 0 #ff00ff;
        clip-path: inset(0 0 0 0);
        animation: glitch-anim-2 0.3s infinite linear alternate-reverse;
        opacity: 0.8;
        z-index: -1;
      }

      @keyframes glitch-anim-1 {
        0% {
          clip-path: inset(20% 0 80% 0);
          transform: translate(0);
        }
        10% {
          clip-path: inset(10% 0 60% 0);
          transform: translate(-2px, 2px);
        }
        20% {
          clip-path: inset(50% 0 20% 0);
          transform: translate(2px, -2px);
        }
        30% {
          clip-path: inset(30% 0 70% 0);
          transform: translate(-2px, -2px);
        }
        40% {
          clip-path: inset(80% 0 10% 0);
          transform: translate(2px, 2px);
        }
        50% {
          clip-path: inset(5% 0 85% 0);
          transform: translate(-1px, 1px);
        }
        60% {
          clip-path: inset(70% 0 15% 0);
          transform: translate(1px, -1px);
        }
        70% {
          clip-path: inset(40% 0 50% 0);
          transform: translate(-1px, -1px);
        }
        80% {
          clip-path: inset(15% 0 75% 0);
          transform: translate(1px, 1px);
        }
        90% {
          clip-path: inset(60% 0 30% 0);
          transform: translate(-2px, 2px);
        }
        100% {
          clip-path: inset(25% 0 65% 0);
          transform: translate(0);
        }
      }

      @keyframes glitch-anim-2 {
        0% {
          clip-path: inset(25% 0 65% 0);
          transform: translate(0);
        }
        10% {
          clip-path: inset(60% 0 30% 0);
          transform: translate(2px, -2px);
        }
        20% {
          clip-path: inset(15% 0 75% 0);
          transform: translate(-2px, 2px);
        }
        30% {
          clip-path: inset(40% 0 50% 0);
          transform: translate(2px, 2px);
        }
        40% {
          clip-path: inset(70% 0 15% 0);
          transform: translate(-2px, -2px);
        }
        50% {
          clip-path: inset(5% 0 85% 0);
          transform: translate(1px, -1px);
        }
        60% {
          clip-path: inset(80% 0 10% 0);
          transform: translate(-1px, 1px);
        }
        70% {
          clip-path: inset(30% 0 70% 0);
          transform: translate(1px, 1px);
        }
        80% {
          clip-path: inset(50% 0 20% 0);
          transform: translate(-1px, -1px);
        }
        90% {
          clip-path: inset(10% 0 60% 0);
          transform: translate(2px, -2px);
        }
        100% {
          clip-path: inset(20% 0 80% 0);
          transform: translate(0);
        }
      }

      @media (max-width: 640px) {
        .mainTitle {
          padding: 1rem 1.5rem;
        }

        .mainTitle::before,
        .mainTitle::after {
          padding: 1rem 1.5rem;
        }
      }
    `}</style>
  </div>
);
