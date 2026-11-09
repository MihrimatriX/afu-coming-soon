export const SystemMessage = ({ text }: { text: string }) => (
  <div className="systemMessage">
    <p className="text">
      {text} <span className="cursor">_</span>
    </p>
    <style jsx>{`
      .systemMessage {
        margin-top: 0.5rem;
        margin-bottom: 0;
        text-align: center;
        opacity: 0.6;
        position: relative;
        z-index: 10;
        pointer-events: auto;
        min-height: 2rem;
        width: 100%;
      }

      @media (max-width: 640px) {
        .systemMessage {
          margin-top: 0.5rem;
          margin-bottom: 0;
        }
      }

      .text {
        font-size: 0.75rem;
        color: #4ade80;
        font-family: "Courier New", "Consolas", "Monaco", monospace;
      }

      .cursor {
        animation: pulse 1s infinite;
        color: #22c55e;
      }

      @keyframes pulse {
        0%,
        100% {
          opacity: 1;
        }

        50% {
          opacity: 0;
        }
      }
    `}</style>
  </div>
);
