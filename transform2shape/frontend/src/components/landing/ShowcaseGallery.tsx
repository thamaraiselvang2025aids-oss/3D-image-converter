import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import * as THREE from "three";
import InteractiveTiltCard from "../ui/InteractiveTiltCard";
import KineticWords from "../ui/KineticWords";
import { useReducedMotion } from "../../hooks/useReducedMotion";

type SampleKind = "product" | "sculpture" | "furniture" | "mechanical" | "everyday";

function ShowcaseMesh({ kind }: { kind: SampleKind }) {
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useReducedMotion();
  useFrame((_, delta) => {
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += delta * 0.4;
    }
  });

  if (kind === "product") {
    // Minimalist Studio Speaker
    return (
      <group ref={groupRef}>
        <mesh>
          <cylinderGeometry args={[0.62, 0.68, 1.35, 36]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.15, 0.56]}>
          <torusGeometry args={[0.3, 0.045, 16, 36]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.15, 0.54]}>
          <sphereGeometry args={[0.18, 24, 24]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    );
  }

  if (kind === "sculpture") {
    return (
      <group ref={groupRef}>
        <mesh>
          <torusKnotGeometry args={[0.58, 0.19, 128, 24]} />
          <meshPhysicalMaterial color="#8b5cf6" metalness={0.45} roughness={0.2} clearcoat={0.8} />
        </mesh>
      </group>
    );
  }

  if (kind === "furniture") {
    // Minimalist Stool
    return (
      <group ref={groupRef}>
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.68, 0.68, 0.14, 36]} />
          <meshStandardMaterial color="#6366f1" roughness={0.45} metalness={0.2} />
        </mesh>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, i) => (
          <mesh key={i} position={[0.42 * Math.cos(ang), -0.1, 0.42 * Math.sin(ang)]}>
            <cylinderGeometry args={[0.06, 0.05, 1.0, 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
          </mesh>
        ))}
      </group>
    );
  }

  if (kind === "mechanical") {
    // Precision Gear Ring
    return (
      <group ref={groupRef} rotation={[Math.PI / 4, 0, 0]}>
        <mesh>
          <torusGeometry args={[0.62, 0.16, 16, 40]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
        </mesh>
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * Math.PI) / 4;
          return (
            <mesh key={i} position={[0.82 * Math.cos(a), 0.82 * Math.sin(a), 0]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.2, 0.16, 0.22]} />
              <meshStandardMaterial color="#38bdf8" metalness={0.75} roughness={0.25} />
            </mesh>
          );
        })}
      </group>
    );
  }

  // Everyday object: Ceramic Mug
  return (
    <group ref={groupRef}>
      <mesh>
        <cylinderGeometry args={[0.52, 0.46, 1.05, 32]} />
        <meshPhysicalMaterial color="#c4b5fd" roughness={0.3} clearcoat={0.6} />
      </mesh>
      <mesh position={[0.56, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.28, 0.07, 16, 28, Math.PI]} />
        <meshPhysicalMaterial color="#c4b5fd" roughness={0.3} clearcoat={0.6} />
      </mesh>
    </group>
  );
}

const SHOWCASE_ITEMS: { id: SampleKind; name: string; category: string }[] = [
  { id: "product", name: "Acoustic Pod", category: "Product Object" },
  { id: "sculpture", name: "Twisted Monolith", category: "Decorative Sculpture" },
  { id: "furniture", name: "Studio Stool", category: "Furniture" },
  { id: "mechanical", name: "Drive Ring", category: "Mechanical Object" },
  { id: "everyday", name: "Ceramic Mug", category: "Everyday Object" },
];

export default function ShowcaseGallery() {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; x: number; scrollLeft: number; lastX: number; lastTime: number; velocity: number } | null>(null);
  const [selectedItem, setSelectedItem] = useState<(typeof SHOWCASE_ITEMS)[number] | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedItem(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedItem]);

  const scrollTrack = (direction: -1 | 1) => {
    trackRef.current?.scrollBy({ left: direction * 300, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const handleTrackPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || (event.target as Element).closest("canvas, button, a")) return;
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleTrackPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const now = performance.now();
    const elapsed = Math.max(now - drag.lastTime, 1);
    drag.velocity = (drag.lastX - event.clientX) / elapsed;
    drag.lastX = event.clientX;
    drag.lastTime = now;
    event.currentTarget.scrollLeft = drag.scrollLeft + drag.x - event.clientX;
  };

  const handleTrackPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (!reducedMotion && Math.abs(drag.velocity) > 0.08) {
      event.currentTarget.scrollBy({ left: drag.velocity * 360, behavior: "smooth" });
    }
  };

  return (
    <section id="showcase" className="py-24 sm:py-32 border-t border-white/[0.06]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-violet-300 mb-3">
              Interactive 3D Showcase
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              <KineticWords text="See what a single image can become." />
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs font-mono text-slate-400 border border-white/10 rounded-full px-3.5 py-1.5 w-fit">
              Pre-built Three.js Sample Assets · Drag to Rotate
            </p>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                aria-label="Show previous 3D samples"
                className="rounded-full border border-white/10 p-2 text-slate-300 transition-colors hover:border-violet-400/40 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                aria-label="Show next 3D samples"
                className="rounded-full border border-white/10 p-2 text-slate-300 transition-colors hover:border-violet-400/40 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={trackRef}
          className="showcase-track flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-4 touch-pan-x"
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerUp}
          onPointerCancel={handleTrackPointerUp}
          aria-label="Interactive 3D sample gallery"
        >
          {SHOWCASE_ITEMS.map((item) => (
            <InteractiveTiltCard
              key={item.id}
              className="group glass-panel w-[250px] shrink-0 snap-center overflow-hidden rounded-2xl"
            >
              <div className="relative h-52 bg-gradient-to-b from-[#131625] to-[#0a0c14]">
                <Canvas camera={{ position: [0, 0.5, 2.9], fov: 40 }}>
                  <ambientLight intensity={0.5} />
                  <directionalLight position={[3, 4, 3]} intensity={1.5} />
                  <Environment resolution={64}>
                    <Lightformer form="rect" intensity={1.5} color="#8b5cf6" scale={[3, 3, 1]} position={[2, 2, 2]} />
                    <Lightformer form="rect" intensity={1.2} color="#22d3ee" scale={[3, 3, 1]} position={[-2, 1, -2]} />
                  </Environment>
                  <ShowcaseMesh kind={item.id} />
                  <OrbitControls enableZoom={false} enablePan={false} />
                </Canvas>
                <span className="pointer-events-none absolute top-2.5 right-2.5 rounded bg-black/50 px-2 py-0.5 text-[10px] font-mono text-slate-300 border border-white/10">
                  Sample
                </span>
              </div>
              <div className="border-t border-white/[0.06] p-4">
                <p className="mb-1 text-[11px] font-mono uppercase tracking-wider text-cyan-300/80">
                  {item.category}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-white transition-colors group-hover:text-violet-200">
                    {item.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    aria-label={`Open larger 3D preview of ${item.name}`}
                    className="rounded-lg p-2 text-slate-400 opacity-70 transition-all hover:bg-violet-500/15 hover:text-white focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 group-hover:opacity-100"
                  >
                    <Expand className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </InteractiveTiltCard>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedItem && (
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#03040a]/85 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedItem(null);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedItem.name} 3D preview`}
              className="glass-panel w-full max-w-3xl overflow-hidden rounded-3xl"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">{selectedItem.category}</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-white">{selectedItem.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Close 3D preview"
                  className="rounded-lg p-2 text-slate-300 hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="h-[55vh] min-h-[300px] bg-gradient-to-b from-[#131625] to-[#07080d]">
                <Canvas
                  dpr={[1, 1.5]}
                  camera={{ position: [0, 0.5, 3.8], fov: 40 }}
                  frameloop={reducedMotion ? "demand" : "always"}
                >
                  <ambientLight intensity={0.55} />
                  <directionalLight position={[3, 4, 3]} intensity={1.6} />
                  <Environment resolution={64}>
                    <Lightformer form="rect" intensity={1.5} color="#8b5cf6" scale={[3, 3, 1]} position={[2, 2, 2]} />
                    <Lightformer form="rect" intensity={1.2} color="#22d3ee" scale={[3, 3, 1]} position={[-2, 1, -2]} />
                  </Environment>
                  <ShowcaseMesh kind={selectedItem.id} />
                  <OrbitControls enablePan minDistance={2} maxDistance={8} />
                </Canvas>
              </div>
              <p className="border-t border-white/[0.08] px-5 py-3 text-xs text-slate-400">
                Sample asset · Drag to rotate and use the scroll wheel or pinch to zoom.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
