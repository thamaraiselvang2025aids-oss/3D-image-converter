import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { motion } from "framer-motion";
import * as THREE from "three";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const TECHNOLOGIES = [
  {
    id: "opencv",
    label: "OpenCV",
    description: "Validates and prepares the uploaded image before reconstruction.",
    className: "left-1 top-5",
  },
  {
    id: "triposr",
    label: "TripoSR",
    description: "Predicts the 3D shape from the supplied image.",
    className: "right-1 top-5",
  },
  {
    id: "trimesh",
    label: "Trimesh",
    description: "Checks mesh geometry and prepares the model for export.",
    className: "bottom-3 left-1/2 -translate-x-1/2",
  },
] as const;

function OrbitingCore({ reducedMotion }: { reducedMotion: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!reducedMotion && meshRef.current) meshRef.current.rotation.y += delta * 0.35;
  });

  return (
    <mesh ref={meshRef}>
      <torusKnotGeometry args={[0.52, 0.15, 96, 16, 2, 3]} />
      <meshPhysicalMaterial
        color="#8b5cf6"
        emissive="#312e81"
        emissiveIntensity={0.45}
        metalness={0.45}
        roughness={0.22}
        clearcoat={0.8}
      />
    </mesh>
  );
}

export default function TechnologyOrbit() {
  const [activeTechnology, setActiveTechnology] = useState<(typeof TECHNOLOGIES)[number]["id"]>("triposr");
  const reducedMotion = useReducedMotion();
  const active = TECHNOLOGIES.find(({ id }) => id === activeTechnology) ?? TECHNOLOGIES[0];

  return (
    <div className="mt-6">
      <div className="relative h-56 overflow-hidden rounded-xl border border-white/[0.06] bg-[#080b14]/55">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-14 inset-y-4 rounded-[50%] border border-dashed border-cyan-400/20"
          animate={reducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-24 inset-y-8 rounded-[50%] border border-violet-400/20"
          animate={reducedMotion ? undefined : { rotate: -360 }}
          transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 360 224"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <motion.path
            d="M66 54 Q180 150 294 54 M66 54 Q180 196 180 190 M294 54 Q180 196 180 190"
            fill="none"
            stroke="url(#orbit-line)"
            strokeWidth="1.5"
            strokeDasharray="5 7"
            animate={reducedMotion ? undefined : { strokeDashoffset: [0, -48] }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          />
          <defs>
            <linearGradient id="orbit-line" x1="0" x2="1">
              <stop stopColor="#8b5cf6" stopOpacity=".7" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity=".7" />
            </linearGradient>
          </defs>
        </svg>
        <div className="pointer-events-none absolute left-1/2 top-[45%] h-28 w-28 -translate-x-1/2 -translate-y-1/2">
          <Canvas
            dpr={[1, 1.25]}
            camera={{ position: [0, 0, 2.8], fov: 40 }}
            frameloop={reducedMotion ? "demand" : "always"}
          >
            <ambientLight intensity={0.6} />
            <pointLight position={[2, 2, 3]} intensity={1.4} color="#22d3ee" />
            <pointLight position={[-2, -1, 2]} intensity={1.5} color="#8b5cf6" />
            <OrbitingCore reducedMotion={reducedMotion} />
          </Canvas>
        </div>
        {TECHNOLOGIES.map((technology) => (
          <button
            key={technology.id}
            type="button"
            onClick={() => setActiveTechnology(technology.id)}
            onPointerEnter={() => setActiveTechnology(technology.id)}
            onFocus={() => setActiveTechnology(technology.id)}
            aria-pressed={activeTechnology === technology.id}
            className={`absolute z-10 rounded-full border px-3 py-1.5 text-[10px] font-mono transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 ${
              technology.className
            } ${
              activeTechnology === technology.id
                ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.2)]"
                : "border-white/10 bg-[#0b0e18]/90 text-slate-300 hover:border-violet-300/40 hover:text-white"
            }`}
          >
            {technology.label}
          </button>
        ))}
        <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">
          Interactive pipeline
        </div>
      </div>
      <p className="mt-2 min-h-5 text-xs text-slate-400" aria-live="polite">
        {active.description}
      </p>
    </div>
  );
}
