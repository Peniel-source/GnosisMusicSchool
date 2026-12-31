"use client";

import { Fragment } from "react";
import { motion, type Variants } from "framer-motion";

const line: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
// Transform only, so the browser can run it off the main thread.
const word: Variants = {
  hidden: { transform: "translateY(110%)" },
  visible: { transform: "translateY(0%)", transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};

/** A heading whose words rise into place the first time it is scrolled to. */
export default function AntigravityTextReveal({ text }: { text: string }) {
  return (
    <motion.span variants={line} initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-80px" }}>
      {text.split(" ").map((w, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] align-bottom">
            <motion.span variants={word} className="inline-block">{w}</motion.span>
          </span>
        </Fragment>
      ))}
    </motion.span>
  );
}
