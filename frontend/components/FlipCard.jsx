import { SUIT_SYMBOL } from "@/lib/game";

const RED_SUITS = new Set(["Hearts", "Diamonds"]);

function FlipCardFace({ card }) {
  const isRed = RED_SUITS.has(card.suit);

  return (
    <div className="flip-card__face flip-card__front" data-red={isRed || undefined}>
      <span className="card__rank">{card.rank}</span>
      <span className="card__suit">{SUIT_SYMBOL[card.suit] || card.suit}</span>
    </div>
  );
}

export default function FlipCard({ card, flipped = false }) {
  return (
    <div className="flip-card">
      <div className={`flip-card__inner ${flipped ? "flip-card__inner--flipped" : ""}`}>
        <div className="flip-card__face flip-card__back">
          <span className="card__back">?</span>
        </div>
        <FlipCardFace card={card} />
      </div>
    </div>
  );
}
