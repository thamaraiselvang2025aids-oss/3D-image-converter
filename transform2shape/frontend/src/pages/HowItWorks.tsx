import { Link } from "react-router-dom";
import { ArrowRight, Cpu, Layers, ShieldCheck, Wrench } from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PageBackdrop from "../components/layout/PageBackdrop";
import KineticWords from "../components/ui/KineticWords";
import { useReducedMotion } from "../hooks/useReducedMotion";

const PIPELINE = [
  { stage: "01. Upload & Validate", detail: "OpenCV & Pillow verify extension, MIME type, size, resolution, brightness, and sharpness." },
  { stage: "02. Preprocess & Isolate", detail: "Original image is preserved untouched. Optional rembg removes background clutter into a separate PNG." },
  { stage: "03. AI Reconstruction", detail: "TripoSR predicts a 3D triplane representation and extracts a vertex-colored mesh via marching cubes." },
  { stage: "04. Mesh Validation", detail: "Trimesh removes degenerate faces, centers and normalizes scale, and checks watertightness." },
  { stage: "05. Inspect & Export", detail: "Preview in Three.js with wireframe/solid/textured modes and export to GLB, OBJ, or STL." },
];

const MITIGATIONS = [
  {
    problem: "Hidden Back-Side Geometry",
    mitigation: "Single-image AI estimates unseen surfaces. We provide clear capture guidance and keep the job architecture ready for future multi-view reconstruction.",
  },
  {
    problem: "Low Image Quality & Background Noise",
    mitigation: "Automated OpenCV blur/brightness warnings plus optional rembg background removal with a before/after preview.",
  },
  {
    problem: "Long Inference & GPU Constraints",
    mitigation: "Asynchronous job queue with real-time stage polling, automatic CUDA-to-CPU fallback warnings, and a clearly labelled Demo Mode.",
  },
  {
    problem: "Mesh Defects & Unknown Scale",
    mitigation: "Trimesh cleanup and boundary warnings, normalized dimension reporting (no false physical measurements), and no unsupported print-readiness claims.",
  },
];

export default function HowItWorks() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative isolate flex min-h-screen flex-col text-white">
      <PageBackdrop src="/neon-orbiting-cube-over-digital-terrain.png" />
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl w-full mx-auto space-y-16">
        <div className="space-y-4">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-cyan-300">
            Architecture & Methodology
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
            <KineticWords text="How Transform2Shape Works" />
          </h1>
          <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
            Transform2Shape combines computer vision preprocessing, TripoSR neural 3D reconstruction, and Trimesh geometry validation into a transparent, asynchronous pipeline.
          </p>
        </div>

        {/* Pipeline Steps */}
        <motion.section
          className="space-y-5"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45 }}
        >
          <div className="flex items-center gap-2 text-sm font-mono uppercase tracking-wider text-violet-300">
            <Layers className="h-4 w-4" />
            End-to-End Pipeline
          </div>
          <div className="space-y-3">
            {PIPELINE.map((p) => (
              <motion.div
                key={p.stage}
                className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
                initial={reducedMotion ? false : { opacity: 0, x: -12 }}
                whileInView={reducedMotion ? undefined : { opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.35, delay: reducedMotion ? 0 : PIPELINE.indexOf(p) * 0.055 }}
              >
                <span className="font-display font-semibold text-white min-w-[220px]">{p.stage}</span>
                <p className="text-sm text-slate-300 flex-1">{p.detail}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Limitations & Mitigations */}
        <motion.section
          className="space-y-5"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45 }}
        >
          <div className="flex items-center gap-2 text-sm font-mono uppercase tracking-wider text-cyan-300">
            <Wrench className="h-4 w-4" />
            Practical Solutions to Single-Image Limitations
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MITIGATIONS.map((m) => (
              <motion.div
                key={m.problem}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-2"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35 }}
              >
                <h3 className="font-display text-base font-semibold text-white">{m.problem}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{m.mitigation}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Licensing & Hardware */}
        <motion.section
          className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45 }}
        >
          <div className="flex items-center gap-2 text-sm font-mono uppercase tracking-wider text-amber-300">
            <ShieldCheck className="h-4 w-4" />
            Model Weights, Hardware & Licensing
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-300 leading-relaxed">
            <div className="space-y-2">
              <p className="font-semibold text-white flex items-center gap-2">
                <Cpu className="h-4 w-4 text-violet-300" />
                TripoSR Weights & Hardware
              </p>
              <p>
                TripoSR weights (<code className="text-cyan-300">stabilityai/TripoSR</code>) run best on an NVIDIA GPU with CUDA (6+ GB VRAM recommended). CPU fallback is supported for testing but is significantly slower.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-white">Licensing Verification</p>
              <p>
                TripoSR code and weights are subject to their upstream open-source / model license terms. Verify model weights and commercial-use conditions before production deployment.
              </p>
            </div>
          </div>
        </motion.section>

        <div className="flex justify-start">
          <Link
            to="/studio"
            data-magnetic
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white hover:brightness-110"
          >
            Launch 3D Studio
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
