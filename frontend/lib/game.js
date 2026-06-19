export const SUIT_SYMBOL = {
  Hearts: "♥",
  Diamonds: "♦",
  Clubs: "♣",
  Spades: "♠",
};

export function cardValue(card) {
  if (!card) return 0;
  const rank = String(card.rank);
  if (/^\d+$/.test(rank)) return parseInt(rank, 10);
  if (rank === "A") return 1;
  if (rank === "J") return 11;
  if (rank === "Q") return 12;
  if (rank === "K") {
    const suit = (card.suit || "").toLowerCase();
    if (suit === "hearts" || suit === "diamonds") return 0;
    return 13;
  }
  return 0;
}

export function handScore(hand) {
  return hand.reduce((sum, card) => sum + cardValue(card), 0);
}

export function formatPhase(phase) {
  const labels = {
    initial_peek: "Opening peek",
    player_turn: "Your turn",
    draw: "Draw",
    decide: "Choose discard",
    action: "Special action",
    next_turn: "Finish turn",
    game_over: "Game over",
  };
  return labels[phase] || phase;
}

/** Which player's hand is shown in front of this device. */
export function getViewerPlayerIndex(state, stickModePlayerIndex, seatPlayerIndex = 0) {
  if (state.mode === "online") {
    const youIndex = state.players.findIndex((player) => player.isYou);
    if (youIndex >= 0) return youIndex;
  }
  if (stickModePlayerIndex !== null) return stickModePlayerIndex;
  if (seatPlayerIndex >= 0 && seatPlayerIndex < state.players.length) {
    return seatPlayerIndex;
  }
  return state.players.findIndex((player) => player.id === state.currentPlayerId);
}

/** True when the seated player may draw, discard, and take turn actions. */
export function viewerCanPlay(state, seatPlayerIndex = 0) {
  if (state.mode === "online") {
    return state.players.some(
      (player) => player.isYou && player.id === state.currentPlayerId
    );
  }
  const currentIndex = state.players.findIndex((player) => player.id === state.currentPlayerId);
  return currentIndex === seatPlayerIndex;
}
