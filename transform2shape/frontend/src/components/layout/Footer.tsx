import { Link } from "react-router-dom";
import { BrandLogo } from "./Navbar";

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#06070b] py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo />
            <p className="max-w-md text-sm text-slate-400 leading-relaxed">
              From Pixels to Possibilities. Transform2Shape converts ordinary 2D object photographs into interactive 3D meshes using TripoSR, OpenCV, and Trimesh.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Product</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/product" className="hover:text-white transition-colors">
                  Product
                </Link>
              </li>
              <li>
                <Link to="/studio" className="hover:text-white transition-colors">
                  3D Studio
                </Link>
              </li>
              <li>
                <Link to="/creations" className="hover:text-white transition-colors">
                  My Creations
                </Link>
              </li>
              <li>
                <Link to="/showcase" className="hover:text-white transition-colors">
                  Showcase
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-white transition-colors">
                  Features
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Resources</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/how-it-works" className="hover:text-white transition-colors">
                  Documentation
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/VAST-AI-Research/TripoSR"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  TripoSR on GitHub
                </a>
              </li>
              <li>
                <a
                  href="http://localhost:8000/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  API Reference (Swagger)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Transform2Shape. Built as an AI Image-to-3D MVP.</p>
          <p>Single-image 3D reconstruction powered by TripoSR & Trimesh.</p>
        </div>
      </div>
    </footer>
  );
}
