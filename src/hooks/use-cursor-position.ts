import { useEffect, useRef, type RefObject } from "react";

// İmleç gizleme globals.css'te (cursor: none !important); burada yalnızca konum.
// Konum React state'ine yazılmaz: her harekette yeniden render yerine, kare başına en fazla bir kez
// elemanın transform'u güncellenir (left/top yerine transform: yerleşim hesabı tetiklemez).
export const useCursorFollow = (ref: RefObject<HTMLElement | null>) => {
  const pos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let raf = 0;
    const apply = () => {
      raf = 0;
      const el = ref.current;
      if (el)
        el.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) translate(-50%, -50%)`;
    };
    const onMove = (e: MouseEvent) => {
      pos.current = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(apply);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [ref]);

  // son bilinen konum (sağ tık mesajı gibi anlık okumalar için)
  return pos;
};
