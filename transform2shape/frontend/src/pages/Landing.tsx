import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PageBackdrop from "../components/layout/PageBackdrop";
import KineticWords from "../components/ui/KineticWords";
import { useReducedMotion } from "../hooks/useReducedMotion";

const HIGHLIGHTS = [
  "AI-powered reconstruction",
  "Interactive 3D preview",
  "Multiple export formats",
  "Simple creation workflow",
];

const DESTINATIONS = [
  {
    title: "Product & Features",
    description: "Explore the image-to-3D demo, reconstruction, viewing, and export capabilities.",
    to: "/product",
  },
  {
    title: "Browse the showcase",
    description: "Rotate a collection of clearly labelled 3D sample objects.",
    to: "/showcase",
  },
];

export default function Landing() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-[#07080d] text-white overflow-x-hidden">
      <Navbar />

      <section className="relative isolate flex min-h-[calc(100vh-4rem)] items-center overflow-hidden bg-[#07080d] bg-grid-subtle pt-28 pb-16 sm:pt-36 sm:pb-24">
        <video
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-[62%_center]"
          src="/hero-demo.mp4"
          poster="/hero-demo-poster.jpg"
          autoPlay={!reducedMotion}
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          style={{ filter: "brightness(1.25)" }}
        />
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#07080d]/95 via-[#07080d]/65 to-[#07080d]/20" />
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#07080d]/70 via-transparent to-[#07080d]/25" />
        <div
          className="pointer-events-none absolute -top-40 left-1/2 z-[2] h-[500px] w-[900px] -translate-x-1/2 rounded-full opacity-25 blur-[120px]"
          style={{ background: "linear-gradient(135deg, #7c3aed 0%, #22d3ee 100%)" }}
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <motion.div
              className="space-y-6"
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                AI-POWERED 3D GENERATION
              </div>

              <h1 className="font-display text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-tight leading-[1.05]">
                <KineticWords text="Your Images." />
                <br />
                <span className="bg-gradient-to-r from-violet-400 via-lavender-soft to-cyan-300 bg-clip-text text-transparent">
                  <KineticWords text="Reimagined in 3D." />
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-slate-300 leading-relaxed">
                Transform ordinary images into interactive 3D models. Create, explore, and export new
                dimensions with the power of AI.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/studio"
                  data-magnetic
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 transition-all"
                >
                  Start Creating
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-6 py-3.5 text-sm font-medium text-slate-200 hover:bg-white/[0.07] hover:border-white/25 transition-all"
                >
                  Explore the Technology
                </Link>
              </div>

              <p className="text-xs font-mono text-slate-400">
                No 3D modelling experience required.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="relative isolate">
        <PageBackdrop fixed={false} />
        <div className="relative z-10">
          <div className="border-y border-white/[0.08] bg-[#0a0c13]/60 backdrop-blur-sm">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {HIGHLIGHTS.map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-300">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-300">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <section className="py-20 sm:py-28">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 max-w-2xl">
                <p className="mb-3 text-xs font-mono uppercase tracking-[0.2em] text-violet-300">
                  Discover Transform2Shape
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  A dedicated page for every part of the experience.
                </h2>
              </div>
              <div className="grid gap-5 md:grid-cols-3">
                {DESTINATIONS.map((destination) => (
                  <Link
                    key={destination.to}
                    to={destination.to}
                    className="group rounded-2xl border border-white/[0.08] bg-[#07080d]/55 p-6 backdrop-blur-sm transition-colors hover:border-violet-400/40 hover:bg-[#07080d]/70"
                  >
                    <h3 className="font-display text-lg font-semibold text-white">{destination.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{destination.description}</p>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cyan-300">
                      Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="relative overflow-hidden border-t border-white/[0.08] py-20 sm:py-28">
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(124,58,237,0.35) 0%, rgba(34,211,238,0.12) 45%, transparent 75%)",
              }}
            />
            <div className="relative mx-auto max-w-4xl space-y-6 px-4 text-center">
              <h2 className="font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
                Your next dimension starts here.
              </h2>
              <p className="mx-auto max-w-xl text-base text-slate-300 sm:text-lg">
                Upload an image. Let AI build the shape. Explore what&apos;s possible.
              </p>
              <Link
                to="/studio"
                data-magnetic
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-violet-600/30 transition-all hover:brightness-110"
              >
                Create Your First 3D Model
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </section>
        </div>
      </div>

      <Footer />
    </div>
  );
}
