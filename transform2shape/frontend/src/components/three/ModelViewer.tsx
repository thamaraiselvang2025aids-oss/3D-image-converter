import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Grid, Lightformer, OrbitControls } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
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

function ViewportPlaceholder() {
  return (
    <group position={[0, 0.05, 0]}>
      <mesh>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshBasicMaterial color="#B69AFF" wireframe transparent opacity={0.68} />
      </mesh>
      <mesh rotation={[0.85, 0.2, 0.42]}>
        <torusGeometry args={[1.06, 0.008, 8, 128]} />
        <meshBasicMaterial color="#35D5F2" transparent opacity={0.62} />
      </mesh>
      <mesh rotation={[0.22, -0.75, 1.15]}>
        <torusGeometry args={[1.2, 0.006, 8, 128]} />
        <meshBasicMaterial color="#9461FF" transparent opacity={0.48} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshBasicMaterial color="#8AEAFF" wireframe transparent opacity={0.68} />
      </mesh>
    </group>
  );
}

type ModelLoadState = "idle" | "loading" | "ready" | "error";

interface ModelViewerProps {
  modelUrl: string | null;
  hasTextures: boolean;
  isDemo?: boolean;
  isGenerating?: boolean;
  currentStage?: string;
  onRendererStatus?: (active: boolean) => void;
  onModelLoadState?: (state: ModelLoadState) => void;
}

export default function ModelViewer({
  modelUrl,
  hasTextures,
  isDemo = false,
  isGenerating = false,
  currentStage = "",
  onRendererStatus,
  onModelLoadState,
}: ModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const rendererActiveRef = useRef(false);
  const rendererCleanupRef = useRef<(() => void) | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(hasTextures ? "textured" : "solid");
  const [showGrid, setShowGrid] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);

  useEffect(() => {
    setViewMode(hasTextures ? "textured" : "solid");
  }, [hasTextures, modelUrl]);

  useEffect(() => {
    if (modelUrl) {
      setLoadingModel(true);
      setLoadError(null);
      onModelLoadState?.("loading");
    } else {
      setLoadingModel(false);
      setLoadError(null);
      onModelLoadState?.("idle");
    }
  }, [modelUrl, onModelLoadState]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (!rendererActiveRef.current) onRendererStatus?.(false);
    }, 4000);
    return () => {
      window.clearTimeout(timeout);
      rendererCleanupRef.current?.();
    };
  }, [onRendererStatus]);

  const handleResetCamera = useCallback(() => {
    controlsRef.current?.reset();
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    setFullscreenError(null);
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      setFullscreenError(
        error instanceof Error ? error.message : "Fullscreen mode could not be started."
      );
    }
  };

  const handleModelLoaded = useCallback(() => {
    setLoadingModel(false);
    onModelLoadState?.("ready");
  }, [onModelLoadState]);

  const handleModelError = useCallback(
    (message: string) => {
      setLoadingModel(false);
      setLoadError(message);
      onModelLoadState?.("error");
    },
    [onModelLoadState]
  );

  const handleRendererCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      rendererCleanupRef.current?.();
      const canvas = gl.domElement;
      const updateStatus = () => {
        const active = !gl.getContext().isContextLost();
        rendererActiveRef.current = active;
        onRendererStatus?.(active);
      };
      const handleContextLost = (event: Event) => {
        event.preventDefault();
        rendererActiveRef.current = false;
        onRendererStatus?.(false);
      };
      const handleContextRestored = () => {
        rendererActiveRef.current = true;
        onRendererStatus?.(true);
      };

      canvas.addEventListener("webglcontextlost", handleContextLost);
      canvas.addEventListener("webglcontextrestored", handleContextRestored);
      rendererCleanupRef.current = () => {
        canvas.removeEventListener("webglcontextlost", handleContextLost);
        canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      };
      updateStatus();
    },
    [onRendererStatus]
  );

  return (
    <div
      ref={containerRef}
      className="studio-panel relative flex flex-col overflow-hidden rounded-xl h-[480px] sm:h-[540px] xl:h-[600px]"
    >
      {/* Top Toolbar */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300/[0.10] bg-[#0B1020]/80 backdrop-blur-md px-3.5 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono font-medium text-slate-100">
            3D Viewport
          </span>
          {isDemo && modelUrl && (
          <span className="rounded-md bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-xs font-mono text-amber-300">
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
                aria-pressed={viewMode === mode}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                  viewMode === mode
                    ? "bg-violet-400/15 text-violet-100 border border-violet-300/35"
                    : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent"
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
            aria-pressed={showGrid}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              showGrid ? "text-cyan-200 bg-cyan-300/[0.08]" : "text-slate-400 hover:text-white"
            }`}
          >
            Grid
          </button>

          <button
            type="button"
            onClick={handleResetCamera}
            aria-label="Reset camera"
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.05]"
            title="Reset camera"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.05]"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="studio-viewport relative flex-1 min-h-0 overflow-hidden">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [2.4, 1.8, 2.8], fov: 42 }}
          fallback={<div className="flex h-full items-center justify-center p-6 text-center text-sm text-amber-100">WebGL is unavailable in this browser.</div>}
          onCreated={handleRendererCreated}
        >
            <ambientLight intensity={0.55} />
            <directionalLight position={[4, 6, 4]} intensity={1.6} castShadow />
            <pointLight position={[-4, 2, -3]} intensity={0.9} color="#35D5F2" />
            <Environment resolution={128}>
              <Lightformer form="rect" intensity={1.8} color="#F4F5FA" scale={[5, 5, 1]} position={[3, 4, 3]} />
              <Lightformer form="rect" intensity={1.2} color="#9461FF" scale={[4, 4, 1]} position={[-4, 2, -2]} />
            </Environment>

            {modelUrl ? (
              <LoadedGLBModel
                url={modelUrl}
                viewMode={viewMode}
                hasTextures={hasTextures}
                onLoaded={handleModelLoaded}
                onError={handleModelError}
              />
            ) : (
              <ViewportPlaceholder />
            )}

            {showGrid && (
              <Grid
                position={[0, -1.05, 0]}
                args={[12, 12]}
                cellSize={0.5}
                cellThickness={0.4}
                cellColor="#17233A"
                sectionSize={2}
                sectionThickness={0.7}
                sectionColor="#263453"
                fadeDistance={10}
              />
            )}

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.06, 0]} receiveShadow>
              <planeGeometry args={[12, 12]} />
              <shadowMaterial opacity={0.25} />
            </mesh>

            <OrbitControls ref={controlsRef} makeDefault minDistance={1.2} maxDistance={10} />
            <axesHelper args={[0.45]} position={[-1.25, -0.9, 0]} />
        </Canvas>

        {!modelUrl && !isGenerating && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center p-8 text-center">
            <div className="rounded-xl border border-slate-300/[0.10] bg-[#080D19]/60 px-4 py-3 backdrop-blur-sm">
              <p className="font-display text-base font-medium text-slate-100">No 3D Model Loaded</p>
              <p className="mt-1 max-w-xs text-sm text-slate-300">
                Upload an image and start reconstruction to inspect the interactive mesh.
              </p>
            </div>
          </div>
        )}

        {(loadingModel || isGenerating) && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07080d]/75 backdrop-blur-sm p-6 text-center">
            <div className="mb-4 h-10 w-10 rounded-full border-2 border-violet-300/25 border-t-cyan-200 motion-safe:animate-spin" />
            <p className="text-base font-medium text-white">
              {isGenerating ? currentStage || "Processing..." : "Loading 3D mesh..."}
            </p>
            {isGenerating && (
              <p className="mt-1 text-sm text-slate-300">
                Real-time job status from backend
              </p>
            )}
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07080d]/85 p-6 text-center">
            <p className="text-base font-medium text-rose-300">Failed to load 3D model</p>
            <p className="mt-1 text-sm text-slate-300 max-w-sm">{loadError}</p>
          </div>
        )}

        {fullscreenError && (
          <p role="status" className="absolute bottom-3 left-3 right-3 z-30 rounded-lg border border-amber-300/20 bg-[#080D19]/90 px-3 py-2 text-sm text-amber-100">
            {fullscreenError}
          </p>
        )}
      </div>
    </div>
  );
}
