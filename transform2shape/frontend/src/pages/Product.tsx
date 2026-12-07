import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PageBackdrop from "../components/layout/PageBackdrop";
import ProductDemo from "../components/landing/ProductDemo";
import FeatureSection from "../components/landing/FeatureSection";

export default function Product() {
  return (
    <div className="relative isolate min-h-screen text-white">
      <PageBackdrop />
      <Navbar />
      <main className="relative z-10 pt-16">
        <ProductDemo />
        <FeatureSection />
      </main>
      <Footer />
    </div>
  );
}
