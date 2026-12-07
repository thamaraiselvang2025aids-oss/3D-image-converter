import { motion } from "framer-motion";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface KineticWordsProps {
  text: string;
}

export default function KineticWords({ text }: KineticWordsProps) {
  const reducedMotion = useReducedMotion();
  const words = text.split(" ");

  return (
    <>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="mr-[0.24em] inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={reducedMotion ? false : { opacity: 0, y: "110%" }}
            whileInView={reducedMotion ? undefined : { opacity: 1, y: "0%" }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 0.48, delay: reducedMotion ? 0 : index * 0.055, ease: [0.22, 1, 0.36, 1] }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </>
  );
}
