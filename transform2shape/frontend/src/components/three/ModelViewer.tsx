import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Grid, Lightformer, OrbitControls } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { Box, Maximize2, Minimize2, RotateCcw } from "lucide-react";
import type { ViewMode } from "../../types/generation";

interface LoadedMeshProps {
  url: string;
  viewMode: ViewMode;
  hasTextures: boolean;
  onLoaded: () => void;
  onError: (msg: string) => void;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const key of Object.keys(m)) {
          const val = (m as unknown as Record<string, unknown>)[key];
          if (val && typeof val === "object" && "isTexture" in val) {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      });
    }
  });
}

function LoadedGLBModel({ url, viewMode, hasTextures, onLoaded, onError }: LoadedMeshProps) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const currentSceneRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();

    loader.load(
      url,
      (gltf) => {
        if (!active) {
          disposeObject3D(gltf.scene);
          return;
        }
        if (currentSceneRef.current) {
          disposeObject3D(currentSceneRef.current);
        }
        currentSceneRef.current = gltf.scene;
        setScene(gltf.scene);
        onLoaded();
      },
      undefined,
      (err) => {
        if (!active) return;
        onError(err instanceof Error ? err.message : "Failed to load 3D model");
      }
    );

    return () => {
      active = false;
      if (currentSceneRef.current) {
        disposeObject3D(currentSceneRef.current);
        currentSceneRef.current = null;
      }
    };
  }, [url, onLoaded, onError]);

  useEffect(() => {
    if (!scene) return;
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        if (!mesh.userData.originalMaterial) {
          mesh.userData.originalMaterial = mesh.material;
        }

        if (viewMode === "wireframe") {
          mesh.material = new THREE.MeshBasicMaterial({
            color: "#22d3ee",
            wireframe: true,
          });
        } else if (viewMode === "solid" || !hasTextures) {
          mesh.material = new THREE.MeshStandardMaterial({
            color: "#a78bfa",
            roughness: 0.4,
            metalness: 0.25,
          });
        } else {
          mesh.material = mesh.userData.originalMaterial;
        }
      }
    });
  }, [scene, viewMode, hasTextures]);

  if (!scene) return null;
  return <primitive object={scene} />;
}

interface ModelViewerProps {
  modelUrl: string | null;
  hasTextures: boolean;
  isDemo?: boolean;
  isGenerating?: boolean;
  currentStage?: string;
}

export default function ModelViewer({
  modelUrl,
  hasTextures,
  isDemo = false,
  isGenerating = false,
  currentStage = "",
}: ModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(hasTextures ? "textured" : "solid");
  const [showGrid, setShowGrid] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setViewMode(hasTextures ? "textured" : "solid");
  }, [hasTextures, modelUrl]);

  useEffect(() => {
    if (modelUrl) {
      setLoadingModel(true);
      setLoadError(null);
    }
  }, [modelUrl]);

  const handleResetCamera = () => {
    controlsRef.current?.reset();
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      className="glass-panel relative flex flex-col rounded-2xl overflow-hidden h-[460px] sm:h-[560px] lg:h-full min-h-[460px]"
    >
      {/* Top Toolbar */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0c0e16]/85 backdrop-blur-md px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
            3D Viewport
          </span>
          {isDemo && modelUrl && (
            <span className="rounded-md bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono text-amber-300">
              DEMO SAMPLE · NOT AI-GENERATED
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(["textured", "solid", "wireframe"] as ViewMode[]).map((mode) => {
            const disabled = mode === "textured" && !hasTextures;
            return (
              <button
                key={mode}
                type="button"
                disabled={disabled}
                onClick={() => setViewMode(mode)}
                title={disabled ? "Model has no vertex colors or textures" : `Switch to ${mode} mode`}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                  viewMode === mode
                    ? "bg-violet-600/30 text-white border border-violet-400/40"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent"
                } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
              >
                {mode}
              </button>
            );
          })}

          <div className="h-4 w-px bg-white/10 mx-1" />

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
              showGrid ? "text-cyan-300 bg-cyan-500/10" : "text-slate-400 hover:text-white"
            }`}
          >
            Grid
          </button>

          <button
            type="button"
            onClick={handleResetCamera}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.05]"
            title="Reset camera"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.05]"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative flex-1 bg-gradient-to-b from-[#0f121d] to-[#07080d]">
        {modelUrl ? (
          <Canvas shadows camera={{ position: [2.4, 1.8, 2.8], fov: 42 }}>
            <ambientLight intensity={0.55} />
            <directionalLight position={[4, 6, 4]} intensity={1.6} castShadow />
            <pointLight position={[-4, 2, -3]} intensity={0.9} color="#22d3ee" />
            <Environment resolution={128}>
              <Lightformer form="rect" intensity={1.8} color="#ffffff" scale={[5, 5, 1]} position={[3, 4, 3]} />
              <Lightformer form="rect" intensity={1.2} color="#8b5cf6" scale={[4, 4, 1]} position={[-4, 2, -2]} />
            </Environment>

            <LoadedGLBModel
              url={modelUrl}
              viewMode={viewMode}
              hasTextures={hasTextures}
              onLoaded={() => setLoadingModel(false)}
              onError={(msg) => {
                setLoadingModel(false);
                setLoadError(msg);
              }}
            />

            {showGrid && (
              <Grid
                position={[0, -1.05, 0]}
                args={[12, 12]}
                cellSize={0.5}
                cellThickness={0.5}
                cellColor="#1e293b"
                sectionSize={2}
                sectionThickness={1}
                sectionColor="#334155"
                fadeDistance={10}
              />
            )}

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.06, 0]} receiveShadow>
              <planeGeometry args={[12, 12]} />
              <shadowMaterial opacity={0.25} />
            </mesh>

            <OrbitControls ref={controlsRef} makeDefault minDistance={1.2} maxDistance={10} />
          </Canvas>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-slate-400">
              <Box className="h-7 w-7" />
            </div>
            <p className="font-display text-lg font-medium text-slate-200">
              No 3D model loaded
            </p>
            <p className="mt-1.5 max-w-sm text-xs sm:text-sm text-slate-400">
              Upload an image on the left and click Generate 3D Model, or try Demo Mode to inspect a sample mesh.
            </p>
          </div>
        )}

        {(loadingModel || isGenerating) && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07080d]/75 backdrop-blur-sm p-6 text-center">
            <div className="h-10 w-10 rounded-full border-2 border-violet-500/30 border-t-cyan-400 animate-spin mb-4" />
            <p className="text-sm font-medium text-white">
              {isGenerating ? currentStage || "Processing..." : "Loading 3D mesh..."}
            </p>
            {isGenerating && (
              <p className="mt-1 text-xs text-slate-400">
                Real-time job status from backend
              </p>
            )}
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07080d]/85 p-6 text-center">
            <p className="text-sm font-medium text-rose-300">Failed to load 3D model</p>
            <p className="mt-1 text-xs text-slate-400 max-w-sm">{loadError}</p>
          </div>
        )}
      </div>
    </div>
  );
}
