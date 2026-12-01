import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import useMotionPreference from "../ui/useMotionPreference";
import ContactPanel from "./ContactPanel";
import { playFishingShot } from "./fishingShot";
import "./hire-film.css";

type Props = {
  onClose: () => void;
  onSkip: () => void;
};

export default function ContactCatch({ onClose, onSkip }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useMotionPreference();
  const [complete, setComplete] = useState(false);
  const revealed = complete || reduceMotion;

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    const focused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal.showModal();
    return () => {
      modal.close();
      document.body.style.overflow = previousOverflow;
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!canvas.current || reduceMotion) return;
    return playFishingShot(canvas.current, () => setComplete(true));
  }, [reduceMotion]);

  return createPortal(
    <motion.dialog
      ref={dialog}
      className="hire-film"
      aria-label="Contact Guddu Mishra"
      aria-describedby={revealed ? undefined : "hire-description"}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={revealed ? "hire-film-layout is-revealed" : "hire-film-layout"}>
        <header className="hire-film-controls">
          <button type="button" onClick={onClose}>
            <span aria-hidden="true">←</span> Back
          </button>
          {!revealed && (
            <button type="button" onClick={onSkip}>
              Contact details <span aria-hidden="true">↗</span>
            </button>
          )}
        </header>

        {!reduceMotion && (
          <div className="hire-film-stage" aria-hidden="true">
            <div className="hire-film-landscape" />
            <div className="hire-film-atmosphere" />
            <canvas ref={canvas} />
          </div>
        )}

        {!revealed && (
          <p id="hire-description" className="hire-sr-only">
            A fisherman pulls a trout from the water. Contact details follow the short scene.
          </p>
        )}

        <AnimatePresence>
          {revealed && (
            <motion.div
              className="hire-film-contact"
              initial={reduceMotion ? false : { opacity: 0, y: -36, rotate: -2.5, scale: 0.93 }}
              animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 93, damping: 16 }}
            >
              <ContactPanel headingId="hire-contact-heading" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.dialog>,
    document.body
  );
}
