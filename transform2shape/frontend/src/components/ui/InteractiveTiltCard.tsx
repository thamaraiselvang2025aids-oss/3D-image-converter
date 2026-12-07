import { useEffect, useRef, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface InteractiveTiltCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export default function InteractiveTiltCard({
  children,
  className = "",
  onPointerLeave,
  ...props
}: InteractiveTiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (reducedMotion || !("IntersectionObserver" in window)) {
      card.classList.add("is-visible");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        card.classList.add("is-visible");
        observer.disconnect();
      },
      { threshold: 0.12 }
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== "mouse" || !cardRef.current) return;

    const bounds = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    cardRef.current.style.setProperty("--tilt-x", `${((0.5 - y) * 4).toFixed(2)}deg`);
    cardRef.current.style.setProperty("--tilt-y", `${((x - 0.5) * 4).toFixed(2)}deg`);
    cardRef.current.style.setProperty("--glow-x", `${(x * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--glow-y", `${(y * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (cardRef.current) {
      cardRef.current.style.setProperty("--tilt-x", "0deg");
      cardRef.current.style.setProperty("--tilt-y", "0deg");
    }
    onPointerLeave?.(event);
  };

  return (
    <div
      {...props}
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`interactive-tilt ${className}`}
    >
      {children}
    </div>
  );
}
