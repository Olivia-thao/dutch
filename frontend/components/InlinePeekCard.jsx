"use client";

import { useEffect, useState } from "react";
import FlipCard from "@/components/FlipCard";

export default function InlinePeekCard({ card, selected = false, onHide }) {
  const [flipped, setFlipped] = useState(false);
  const [hiding, setHiding] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setFlipped(true));
    return () => cancelAnimationFrame(id);
  }, [card]);

  function handleClick(event) {
    event.stopPropagation();
    if (!flipped || hiding) return;

    setHiding(true);
    setFlipped(false);
    window.setTimeout(onHide, 580);
  }

  return (
    <button
      type="button"
      className={[
        "inline-peek",
        selected && "inline-peek--selected",
        flipped && !hiding && "inline-peek--revealed",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={handleClick}
      aria-label="Tap to hide card"
    >
      <FlipCard card={card} flipped={flipped} />
    </button>
  );
}
