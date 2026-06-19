import { SUIT_SYMBOL } from "@/lib/game";

const RED_SUITS = new Set(["Hearts", "Diamonds"]);

export default function Card({
  card,
  faceDown = false,
  small = false,
  selected = false,
  onClick,
  disabled = false,
  hidden = false,
  dataSlot,
  debugReveal = false,
}) {
  const classes = [
    "card",
    small && "card--small",
    selected && "card--selected",
    faceDown && "card--face-down",
    hidden && "card--hidden",
  ]
    .filter(Boolean)
    .join(" ");

  if (faceDown || !card) {
    const isRed = card && RED_SUITS.has(card.suit);
    return (
      <button
        type="button"
        className={classes}
        onClick={onClick}
        disabled={disabled}
        aria-label={debugReveal && card ? `${card.rank} of ${card.suit}` : "Face down card"}
        data-hand-slot={dataSlot}
      >
        <span className="card__back">?</span>
        {debugReveal && card ? (
          <span className="card__debug-peek" data-red={isRed || undefined}>
            {card.rank}
            {SUIT_SYMBOL[card.suit] || card.suit}
          </span>
        ) : null}
      </button>
    );
  }

  const label = `${card.rank} of ${card.suit}`;
  const isRed = RED_SUITS.has(card.suit);

  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      data-red={isRed || undefined}
      data-hand-slot={dataSlot}
    >
      <span className="card__rank">{card.rank}</span>
      <span className="card__suit">{SUIT_SYMBOL[card.suit] || card.suit}</span>
    </button>
  );
}
