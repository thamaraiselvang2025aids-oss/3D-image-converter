import { Box, Download, Eye, Layers, Sparkles } from "lucide-react";
import InteractiveTiltCard from "../ui/InteractiveTiltCard";
import TechnologyOrbit from "./TechnologyOrbit";

export default function FeatureSection() {
  return (
    <section id="features" className="pt-2 pb-14 sm:pt-4 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-cyan-300 mb-3">
              Capabilities
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Everything you need to bring objects into 3D.
            </h2>
          </div>

          {/* Editorial Row 1: 2 asymmetric feature blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
            <InteractiveTiltCard className="is-visible lg:col-span-7 glass-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-300 mb-6">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="font-display text-2xl font-semibold text-white mb-3">
                  AI Reconstruction
                </h3>
                <p className="text-slate-400 leading-relaxed max-w-xl">
                  Convert 2D images into 3D geometry using TripoSR. Optional OpenCV preprocessing and rembg background isolation help focus the neural network on your subject.
                </p>
                <TechnologyOrbit />
              </div>
              <div className="mt-6 pt-4 border-t border-white/[0.06] flex flex-wrap gap-3 text-xs font-mono text-slate-400">
                <span className="rounded-md bg-white/[0.04] px-2.5 py-1">TripoSR Inference</span>
                <span className="rounded-md bg-white/[0.04] px-2.5 py-1">OpenCV Validation</span>
                <span className="rounded-md bg-white/[0.04] px-2.5 py-1">Optional rembg</span>
              </div>
            </InteractiveTiltCard>

            <InteractiveTiltCard className="is-visible lg:col-span-5 glass-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 mb-6">
                  <Eye className="h-5 w-5" />
                </div>
                <h3 className="font-display text-2xl font-semibold text-white mb-3">
                  Interactive 3D Viewer
                </h3>
                <p className="text-slate-400 leading-relaxed">
                  Rotate, zoom, pan, and inspect generated models in real time with wireframe, solid, and textured shading modes.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/[0.06] text-xs font-mono text-cyan-300/80">
                Powered by Three.js & React Three Fiber
              </div>
            </InteractiveTiltCard>
          </div>

          {/* Editorial Row 2: 3 balanced feature blocks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <InteractiveTiltCard className="is-visible rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
              <Layers className="h-5 w-5 text-violet-300 mb-4" />
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                Texture and Materials
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Preview available AI-generated vertex colors and materials, with honest status reporting when models are untextured.
              </p>
            </InteractiveTiltCard>

            <InteractiveTiltCard className="is-visible rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
              <Download className="h-5 w-5 text-cyan-300 mb-4" />
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                Multiple Export Formats
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Export validated meshes in GLB (preferred for color/material), OBJ, and geometry-focused STL via Trimesh.
              </p>
            </InteractiveTiltCard>

            <InteractiveTiltCard className="is-visible rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
              <Box className="h-5 w-5 text-lavender-soft mb-4" />
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                Easy Workflow
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Create 3D models without mastering complex sculpting or CAD software. Built for students, makers, and developers.
              </p>
            </InteractiveTiltCard>
          </div>
        </div>
    </section>
  );
}
