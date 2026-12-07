import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PageBackdrop from "../components/layout/PageBackdrop";
import ShowcaseGallery from "../components/landing/ShowcaseGallery";

export default function Showcase() {
  return (
    <div className="relative isolate min-h-screen text-white">
      <PageBackdrop src="/neon-orbiting-cube-over-digital-terrain.png" />
      <Navbar />
      <main className="relative z-10 pt-16">
        <ShowcaseGallery />
      </main>
      <Footer />
    </div>
  );
}
