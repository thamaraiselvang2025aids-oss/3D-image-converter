import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import * as THREE from "three";
import KineticWords from "../ui/KineticWords";
import { useReducedMotion } from "../../hooks/useReducedMotion";

function DemoVesselMesh() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.35;
    }
  });

  // Sculptural lathe vessel matching the 2D input illustration
  const points = [
    new THREE.Vector2(0.0, -0.9),
    new THREE.Vector2(0.42, -0.9),
    new THREE.Vector2(0.68, -0.4),
    new THREE.Vector2(0.75, 0.05),
    new THREE.Vector2(0.46, 0.55),
    new THREE.Vector2(0.52, 0.9),
    new THREE.Vector2(0.42, 0.9),
    new THREE.Vector2(0.36, 0.55),
    new THREE.Vector2(0.0, -0.75),
  ];

  return (
    <mesh ref={ref} castShadow receiveShadow>
      <latheGeometry args={[points, 48]} />
      <meshPhysicalMaterial
        color="#7c3aed"
        emissive="#1e1b4b"
        emissiveIntensity={0.3}
        metalness={0.35}
        roughness={0.25}
        clearcoat={0.9}
        clearcoatRoughness={0.12}
      />
    </mesh>
  );
}

export default function ProductDemo() {
  const [revealPosition, setRevealPosition] = useState(50);
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      id="product-demo"
      className="relative py-24 sm:py-32"
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-cyan-300 mb-3">
            Interactive Transformation
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
            <KineticWords text="One image. A whole new dimension." />
          </h2>
          <p className="mt-4 text-slate-400 text-base sm:text-lg">
            Inspect how a single flat photograph becomes an interactive, rotatable 3D object.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-11 gap-6 items-center">
          {/* LEFT: 2D Sample Input */}
          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <span className="rounded-md bg-white/[0.06] border border-white/10 px-2.5 py-1 text-[11px] font-mono tracking-wider text-slate-300">
                INPUT / 2D IMAGE
              </span>
              <span className="text-xs text-slate-400">Sample Reference</span>
            </div>

            <div className="aspect-[4/3] rounded-xl bg-gradient-to-b from-[#131625] to-[#0a0c14] border border-white/[0.06] flex items-center justify-center p-6">
              {/* Crisp 2D studio silhouette representation */}
              <svg viewBox="0 0 240 200" className="h-full w-auto drop-shadow-[0_18px_35px_rgba(124,58,237,0.35)]">
                <defs>
                  <linearGradient id="vase2d" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="55%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                </defs>
                <ellipse cx="120" cy="176" rx="52" ry="8" fill="rgba(0,0,0,0.45)" />
                <path
                  d="M95 36 C95 36, 98 58, 92 75 C72 95, 68 135, 88 168 L152 168 C172 135, 168 95, 148 75 C142 58, 145 36, 145 36 Z"
                  fill="url(#vase2d)"
                />
                <ellipse cx="120" cy="36" rx="25" ry="6" fill="#c4b5fd" opacity="0.65" />
                <ellipse cx="120" cy="36" rx="18" ry="3.5" fill="#1e1b4b" />
              </svg>
            </div>
          </div>

          {/* CENTER: Transformation Connector */}
          <div className="lg:col-span-1 flex lg:flex-col items-center justify-center gap-2 py-2">
            <div className="h-px w-12 lg:h-12 lg:w-px bg-gradient-to-r lg:bg-gradient-to-b from-violet-500/20 via-cyan-400 to-violet-500/20" />
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/40 bg-cyan-400/10 text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.25)]">
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>
            <div className="h-px w-12 lg:h-12 lg:w-px bg-gradient-to-r lg:bg-gradient-to-b from-violet-500/20 via-cyan-400 to-violet-500/20" />
          </div>

          {/* RIGHT: Interactive 3D Output */}
          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 relative overflow-hidden border-violet-500/25">
            <div className="flex items-center justify-between mb-4">
              <span className="rounded-md bg-cyan-500/10 border border-cyan-400/30 px-2.5 py-1 text-[11px] font-mono tracking-wider text-cyan-300">
                OUTPUT / 3D MODEL
              </span>
              <span className="text-xs text-slate-400">Drag to rotate · Scroll to zoom</span>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/[0.06] bg-gradient-to-b from-[#131625] to-[#0a0c14]">
              <Canvas camera={{ position: [0, 0.5, 3.2], fov: 40 }}>
                <ambientLight intensity={0.5} />
                <directionalLight position={[4, 5, 4]} intensity={1.6} color="#ffffff" />
                <pointLight position={[-3, 1, -2]} intensity={1.2} color="#22d3ee" />
                <Environment resolution={128}>
                  <Lightformer form="rect" intensity={2} color="#8b5cf6" scale={[4, 4, 1]} position={[3, 2, 3]} />
                  <Lightformer form="rect" intensity={1.5} color="#22d3ee" scale={[4, 4, 1]} position={[-3, 2, -2]} />
                </Environment>
                <DemoVesselMesh />
                <OrbitControls enablePan={false} minDistance={2} maxDistance={6} />
              </Canvas>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-b from-[#131625] to-[#0a0c14]"
                style={{ clipPath: `inset(0 ${100 - revealPosition}% 0 0)` }}
              >
                <svg viewBox="0 0 240 200" className="h-[78%] w-auto drop-shadow-[0_18px_35px_rgba(124,58,237,0.35)]">
                  <defs>
                    <linearGradient id="comparisonVase" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#a78bfa" />
                      <stop offset="55%" stopColor="#7c3aed" />
                      <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                  </defs>
                  <ellipse cx="120" cy="176" rx="52" ry="8" fill="rgba(0,0,0,0.45)" />
                  <path
                    d="M95 36 C95 36, 98 58, 92 75 C72 95, 68 135, 88 168 L152 168 C172 135, 168 95, 148 75 C142 58, 145 36, 145 36 Z"
                    fill="url(#comparisonVase)"
                  />
                  <ellipse cx="120" cy="36" rx="25" ry="6" fill="#c4b5fd" opacity="0.65" />
                  <ellipse cx="120" cy="36" rx="18" ry="3.5" fill="#1e1b4b" />
                </svg>
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-20 w-px bg-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.9)]"
                style={{ left: `${revealPosition}%` }}
              >
                <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-cyan-200/70 bg-[#0b1020]/90 text-cyan-100 shadow-lg shadow-cyan-500/20">
                  ↔
                </span>
              </div>
            </div>
            <label className="mt-3 flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-slate-400">
              <span>2D Input</span>
              <input
                type="range"
                min="0"
                max="100"
                value={revealPosition}
                onChange={(event) => setRevealPosition(Number(event.target.value))}
                aria-label="Reveal the 2D input against the 3D model"
                className="h-1 min-w-0 flex-1 cursor-ew-resize accent-cyan-400"
              />
              <span>3D Output</span>
            </label>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.02] px-5 py-4">
          <p className="text-xs sm:text-sm text-slate-400">
            <span className="font-medium text-slate-200">Sample demonstration:</span> This preview uses a pre-built 3D asset to illustrate the 2D-to-3D workflow, not a live user-generated result.
          </p>
          <Link
            to="/studio"
            data-magnetic
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-medium text-white hover:brightness-110 transition-all"
          >
            Try It Yourself
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </motion.section>
  );
}
