import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PageBackdrop from "../components/layout/PageBackdrop";
import FeatureSection from "../components/landing/FeatureSection";

export default function Features() {
  return (
    <div className="relative isolate min-h-screen text-white">
      <PageBackdrop />
      <Navbar />
      <main className="relative z-10 pt-16">
        <FeatureSection />
      </main>
      <Footer />
    </div>
  );
}
