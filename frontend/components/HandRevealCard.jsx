"use client";

import { useEffect, useState } from "react";
import FlipCard from "@/components/FlipCard";

export default function HandRevealCard({ card }) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setFlipped(true));
    return () => cancelAnimationFrame(id);
  }, [card]);

  return (
    <div className="hand-reveal" aria-label={`${card.rank} of ${card.suit}`}>
      <FlipCard card={card} flipped={flipped} />
    </div>
  );
}
