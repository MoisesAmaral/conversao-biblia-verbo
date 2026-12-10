import { MotionConfig } from "framer-motion";
import { Comparison } from "./components/Comparison";
import { Demo } from "./components/Demo";
import { FAQ } from "./components/FAQ";
import { Features } from "./components/Features";
import { FinalCTA } from "./components/FinalCTA";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Navbar } from "./components/Navbar";
import { Pains } from "./components/Pains";
import { Pricing } from "./components/Pricing";
import { Steps } from "./components/Steps";
import { StickyCTA } from "./components/StickyCTA";
import { Testimonials } from "./components/Testimonials";

// Ordem pensada para conversão: promessa → dor → como funciona → prova (demo) →
// recursos → depoimentos → preço → objeções → chamada final.
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-paper text-body">
        <Navbar />
        <main>
          <Hero />
          <Pains />
          <Steps />
          <Demo />
          <Features />
          <Testimonials />
          <Pricing />
          <Comparison />
          <FAQ />
          <FinalCTA />
        </main>
        <Footer />
        <StickyCTA />
      </div>
    </MotionConfig>
  );
}
