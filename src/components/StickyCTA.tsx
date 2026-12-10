import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** Barra de compra fixa no celular: aparece depois do herói e some na seção de planos. */
export function StickyCTA() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const plans = document.getElementById("planos");
    let pastHero = false;
    let onPlans = false;
    const update = () => setShow(pastHero && !onPlans);
    const onScroll = () => {
      pastHero = window.scrollY > window.innerHeight * 0.8;
      update();
    };
    const io = new IntersectionObserver(([e]) => {
      onPlans = e.isIntersecting;
      update();
    });
    if (plans) io.observe(plans);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          transition={{ type: "spring", damping: 26, stiffness: 260 }}
          className="dark fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/95 px-4 py-3 backdrop-blur md:hidden"
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-label text-fg">A partir de R$ 29,90/mês</p>
              <p className="text-caption text-fg-subtle">7 dias de garantia</p>
            </div>
            <a href="#planos" className="inline-flex h-control-lg items-center rounded-md bg-brand px-5 text-label text-brand-contrast">
              Ver planos
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
