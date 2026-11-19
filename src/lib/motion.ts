import { stagger, type Variants } from "motion/react";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Parent of a list whose items appear one after another. */
export const staggerList = (step = 0.06): Variants => ({
  hidden: {},
  show: { transition: { delayChildren: stagger(step) } },
});

/** List item: same fade + blur + rise as the CSS `animate-enter` utility. */
export const enterItem: Variants = {
  hidden: { opacity: 0, y: 12, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.45, ease: EASE_OUT },
  },
};
