export const SubtitleContainer = ({
  subtitle,
  variant,
}: {
  subtitle: string;
  variant: "name" | "terminal";
}) => (
  <div className={`subtitleContainer ${variant}`}>
    <p className="subTitle">{subtitle}</p>
    <style jsx>{`
      .subTitle {
        font-size: 0.875rem;
        font-weight: 400;
        margin-top: 1rem;
        letter-spacing: 0.1em;
        color: rgba(74, 222, 128, 0.7);
        position: relative;
        display: inline-block;
        text-transform: uppercase;
        font-family: "Courier New", "Consolas", "Monaco", monospace;
        z-index: 10;
      }

      @media (min-width: 768px) {
        .subTitle {
          font-size: 1rem;
        }
      }

      .subtitleContainer {
        margin-top: 1rem;
        text-align: center;
        position: relative;
        z-index: 10;
      }

      .subtitleContainer.name {
        margin-top: 1.5rem;
        margin-bottom: 0.5rem;
      }

      .subtitleContainer.name p {
        font-size: clamp(1.125rem, 2.5vw, 1.5rem);
        font-weight: 600;
        letter-spacing: 0.08em;
        color: #86efac;
        text-shadow: 0 0 8px rgba(74, 222, 128, 0.5);
        font-family: "Space Grotesk", sans-serif;
      }

      @media (min-width: 768px) {
        .subtitleContainer.name p {
          font-size: clamp(1.25rem, 3vw, 1.75rem);
          letter-spacing: 0.1em;
        }
      }

      .subtitleContainer.terminal {
        font-family: "Courier New", "Consolas", "Monaco", "Menlo", monospace;
        background: rgba(17, 24, 39, 0.85);
        padding: 0.75rem 1.5rem;
        border-radius: 0.25rem;
        display: inline-block;
        border: 2px solid rgba(34, 197, 94, 0.6);
        box-shadow:
          0 0 15px rgba(34, 197, 94, 0.4),
          0 0 30px rgba(34, 197, 94, 0.2),
          inset 0 0 15px rgba(34, 197, 94, 0.15),
          0 4px 6px rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
      }

      .subtitleContainer.terminal p {
        font-size: 0.875rem;
        letter-spacing: 0.15em;
        text-transform: uppercase;
        font-weight: 600;
        font-family: "Courier New", "Consolas", "Monaco", "Menlo", monospace;
        color: #22c55e !important;
        text-shadow:
          0 0 12px rgba(34, 197, 94, 0.8),
          0 0 24px rgba(34, 197, 94, 0.6),
          0 0 36px rgba(34, 197, 94, 0.4),
          0 2px 4px rgba(0, 0, 0, 0.5);
      }

      @media (min-width: 640px) {
        .subtitleContainer.terminal p {
          font-size: 1rem;
        }
      }

      @media (min-width: 768px) {
        .subtitleContainer.terminal p {
          font-size: 1.125rem;
          letter-spacing: 0.2em;
        }
      }

      @media (min-width: 1024px) {
        .subtitleContainer.terminal p {
          font-size: 1.25rem;
        }
      }
    `}</style>
  </div>
);
