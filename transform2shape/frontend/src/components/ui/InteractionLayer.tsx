import { useEffect, useRef } from "react";

export default function InteractionLayer() {
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const spotlight = spotlightRef.current;
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!spotlight || !finePointer.matches || reducedMotion.matches) return;

    let frameId = 0;
    let latestX = 0;
    let latestY = 0;
    let trailX = 0;
    let trailY = 0;
    let trailInitialized = false;
    let activeMagnetic: HTMLElement | null = null;

    const resetMagnetic = () => {
      if (!activeMagnetic) return;
      activeMagnetic.style.translate = "";
      activeMagnetic = null;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;

      latestX = event.clientX;
      latestY = event.clientY;
      document.documentElement.style.setProperty("--cursor-x", `${latestX}px`);
      document.documentElement.style.setProperty("--cursor-y", `${latestY}px`);
      spotlight.style.opacity = "1";

      if (!frameId) {
        if (!trailInitialized) {
          trailX = latestX;
          trailY = latestY;
          trailInitialized = true;
        }
        const animateTrail = () => {
          trailX += (latestX - trailX) * 0.16;
          trailY += (latestY - trailY) * 0.16;
          document.documentElement.style.setProperty("--cursor-trail-x", `${trailX.toFixed(1)}px`);
          document.documentElement.style.setProperty("--cursor-trail-y", `${trailY.toFixed(1)}px`);
          if (Math.abs(latestX - trailX) + Math.abs(latestY - trailY) > 0.5) {
            frameId = window.requestAnimationFrame(animateTrail);
          } else {
            frameId = 0;
          }
        };
        frameId = window.requestAnimationFrame(animateTrail);
      }

      const target = event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-magnetic]:not(:disabled)")
        : null;

      if (target !== activeMagnetic) resetMagnetic();
      if (!target) return;

      activeMagnetic = target;
      const bounds = target.getBoundingClientRect();
      const offsetX = (event.clientX - (bounds.left + bounds.width / 2)) * 0.12;
      const offsetY = (event.clientY - (bounds.top + bounds.height / 2)) * 0.12;
      target.style.translate = `${offsetX.toFixed(1)}px ${offsetY.toFixed(1)}px`;
    };

    const onPointerLeave = () => {
      spotlight.style.opacity = "0";
      resetMagnetic();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      if (frameId) window.cancelAnimationFrame(frameId);
      document.documentElement.style.removeProperty("--cursor-x");
      document.documentElement.style.removeProperty("--cursor-y");
      document.documentElement.style.removeProperty("--cursor-trail-x");
      document.documentElement.style.removeProperty("--cursor-trail-y");
      resetMagnetic();
    };
  }, []);

  return <div ref={spotlightRef} aria-hidden="true" className="cursor-spotlight" />;
}
