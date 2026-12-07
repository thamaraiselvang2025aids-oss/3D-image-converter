import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer, Sparkles, Grid } from "@react-three/drei";
import * as THREE from "three";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useReducedMotion } from "../../hooks/useReducedMotion";

function SculptedCore({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const frameRef = useRef<THREE.LineSegments>(null);

  const frameGeometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(3.2, 3.2, 4, 4);
    return new THREE.EdgesGeometry(plane);
  }, []);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.28;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        state.pointer.y * 0.25 + Math.sin(t * 0.4) * 0.08,
        0.05
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        -state.pointer.x * 0.2,
        0.05
      );
    }
    if (wireRef.current) {
      wireRef.current.rotation.y -= delta * 0.15;
    }
    if (frameRef.current) {
      frameRef.current.rotation.z = Math.sin(t * 0.3) * 0.06;
    }
  });

  return (
    <Float speed={reducedMotion ? 0 : 1.6} rotationIntensity={0.25} floatIntensity={0.45}>
      <group ref={groupRef}>
        {/* Primary sculpted 3D object */}
        <mesh castShadow receiveShadow>
          <torusKnotGeometry args={[0.92, 0.3, 180, 32, 2, 3]} />
          <meshPhysicalMaterial
            color="#8b5cf6"
            emissive="#2e1065"
            emissiveIntensity={0.45}
            metalness={0.55}
            roughness={0.22}
            clearcoat={0.85}
            clearcoatRoughness={0.15}
          />
        </mesh>

        {/* Wireframe reconstruction shell */}
        <mesh ref={wireRef} scale={1.18}>
          <icosahedronGeometry args={[1.35, 2]} />
          <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.14} />
        </mesh>

        {/* 2D Image Plane Frame transitioning into 3D */}
        <lineSegments ref={frameRef} geometry={frameGeometry} position={[0, 0, -1.25]}>
          <lineBasicMaterial color="#a78bfa" transparent opacity={0.45} />
        </lineSegments>
      </group>
    </Float>
  );
}

export default function HeroScene() {
  const isMobile = useIsMobile();
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative h-[420px] sm:h-[520px] lg:h-[580px] w-full">
      {/* Ambient radial glow */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl opacity-70"
        style={{
          background:
            "radial-gradient(circle at 55% 45%, rgba(124, 58, 237, 0.22), rgba(34, 211, 238, 0.08) 45%, transparent 72%)",
        }}
      />

      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 0.4, 5.2], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        className="rounded-3xl"
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 6, 5]} intensity={1.8} color="#f5f3ff" />
        <pointLight position={[-4, -2, 3]} intensity={1.5} color="#22d3ee" />
        <pointLight position={[3, 3, -3]} intensity={1.4} color="#7c3aed" />

        <Environment resolution={256}>
          <Lightformer form="ring" intensity={2} color="#8b5cf6" scale={6} position={[0, 4, -2]} />
          <Lightformer form="rect" intensity={1.8} color="#22d3ee" scale={[6, 2, 1]} position={[-4, 1, 3]} />
          <Lightformer form="rect" intensity={1.4} color="#ffffff" scale={[5, 5, 1]} position={[4, 3, 4]} />
        </Environment>

        <SculptedCore reducedMotion={reducedMotion} />

        {!reducedMotion && (
          <Sparkles
            count={isMobile ? 28 : 60}
            scale={6.5}
            size={1.8}
            speed={0.35}
            opacity={0.55}
            color="#67e8f9"
          />
        )}

        <Grid
          position={[0, -2.1, 0]}
          args={[14, 14]}
          cellSize={0.6}
          cellThickness={0.5}
          cellColor="#1e1b4b"
          sectionSize={3}
          sectionThickness={1}
          sectionColor="#312e81"
          fadeDistance={11}
          fadeStrength={1.5}
        />
      </Canvas>

      {/* Floating telemetry labels */}
      <div className="pointer-events-none absolute top-5 left-5 hidden sm:flex items-center gap-2 rounded-full border border-white/10 bg-[#0e1018]/80 backdrop-blur-md px-3 py-1.5 text-[11px] font-mono text-slate-300">
        <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
        <span>2D PIXELS → 3D MESH</span>
      </div>

      <div className="pointer-events-none absolute bottom-5 right-5 hidden sm:flex items-center gap-3 rounded-xl border border-white/10 bg-[#0e1018]/80 backdrop-blur-md px-3.5 py-2 text-[11px] font-mono text-slate-300">
        <span className="text-violet-300">GLB / OBJ / STL</span>
        <span className="text-white/20">|</span>
        <span className="text-cyan-300">Interactive Viewport</span>
      </div>
    </div>
  );
}
