import { formatPhase, viewerCanPlay } from "@/lib/game";

export default function ActionPanel({
  state,
  error,
  seatPlayerIndex,
  stickModePlayerIndex,
  onDraw,
  onTakeDiscard,
  onCallCambio,
  onSkipAction,
  onNextTurn,
  onCancelSwap,
  onFinishInitialPeek,
  onEnterStickMode,
  onEnterSwapMode,
  onCancelStickMode,
}) {
  if (state.phase === "game_over") return null;

  const currentPlayerIndex = state.players.findIndex((p) => p.id === state.currentPlayerId);
  const seatedPlayerCanPlay = viewerCanPlay(state, seatPlayerIndex);
  const canDraw =
    (state.phase === "player_turn" || state.phase === "draw") && seatedPlayerCanPlay;
  const canCallCambio = state.cambioCalledBy === null;
  const isActionPhase = state.phase === "action";
  const canEndTurn = state.phase === "next_turn" && seatedPlayerCanPlay;
  const showEndTurnHint =
    canEndTurn && state.discardTop
      ? "Stick if you want — anyone can claim a match on the discard. End turn when you're done."
      : "Done with your turn? Pass play to the next player.";
  const canStick =
    state.discardTop && state.phase !== "initial_peek" && state.phase !== "game_over";
  const inStickMode = stickModePlayerIndex !== null;
  const stickerName =
    stickModePlayerIndex !== null ? state.players[stickModePlayerIndex]?.name : null;

  return (
    <div className="action-panel">
      <div className="action-panel__header">
        <span className="phase-badge">{formatPhase(state.phase)}</span>
        <span className="turn-label">{state.currentPlayerName}&apos;s turn</span>
      </div>

      {error ? <p className="error">{error}</p> : null}

      {state.phase === "initial_peek" ? (
        <>
          <p className="action-panel__hint">
            Tap 2 cards in your hand — they flip in place. Memorize them, then continue.
          </p>
          <span className="phase-badge">
            Peeks: {state.currentInitialPeeks}/{state.initialPeeksRequired}
          </span>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onFinishInitialPeek}
            disabled={state.currentInitialPeeks < state.initialPeeksRequired}
          >
            {state.players.findIndex((p) => p.id === state.currentPlayerId) ===
            state.players.length - 1
              ? "Start game"
              : "Ready — next player"}
          </button>
        </>
      ) : null}

      {canDraw ? (
        <>
          <p className="action-panel__hint">
            Click the deck or discard pile on the table, or use the buttons below.
          </p>
          <button type="button" className="btn btn--primary" onClick={() => onDraw()}>
            Draw from deck
          </button>
          {state.discardTop ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() =>
                onTakeDiscard(document.querySelector("[data-discard-target] .pile__discard-slot"))
              }
            >
              Take discard
            </button>
          ) : null}
          {canCallCambio ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => onCallCambio(state.currentPlayerId)}
            >
              Call Cambio
            </button>
          ) : null}
        </>
      ) : null}

      {canStick ? (
        <p className="action-panel__hint">
          Stick anytime: press Stick on your hand, tap any card on the table (yours or someone
          else&apos;s), then confirm. Press Stick again to cancel.
        </p>
      ) : null}

      {inStickMode ? (
        <div className="action-panel__row">
          <span className="phase-badge">
            {stickerName} is sticking — tap a matching card
          </span>
          <button type="button" className="btn btn--ghost" onClick={onCancelStickMode}>
            Cancel stick
          </button>
        </div>
      ) : null}

      {state.phase === "decide" && state.drawnCard ? (
        <>
          <p className="action-panel__hint">
            {inStickMode
              ? "Stick mode: tap a matching face-down card on the table."
              : "Use drawn card: tap a hand card to swap it in, or tap the drawn card to reject it back to discard (Jack/Queen powers still apply)."}
          </p>
          <div className="action-panel__row">
            <button
              type="button"
              className={["btn", !inStickMode && "btn--primary"].filter(Boolean).join(" ")}
              onClick={onEnterSwapMode}
            >
              Use drawn card
            </button>
            <button
              type="button"
              className={["btn", inStickMode && "btn--primary"].filter(Boolean).join(" ")}
              onClick={() => onEnterStickMode(currentPlayerIndex)}
            >
              Stick instead
            </button>
          </div>
        </>
      ) : null}

      {isActionPhase && state.pendingAction === "J" ? (
        <>
          <p className="action-panel__hint">
            {inStickMode
              ? "Stick mode: tap a matching face-down card on the table."
              : "Jack power: pick two face-down cards on the table to swap, or stick instead."}
          </p>
          <div className="action-panel__row">
            <button
              type="button"
              className={["btn", !inStickMode && "btn--primary"].filter(Boolean).join(" ")}
              onClick={onEnterSwapMode}
            >
              Jack swap
            </button>
            <button
              type="button"
              className={["btn", inStickMode && "btn--primary"].filter(Boolean).join(" ")}
              onClick={() => onEnterStickMode(currentPlayerIndex)}
            >
              Stick instead
            </button>
            {!inStickMode ? (
              <>
                <button type="button" className="btn btn--ghost" onClick={onCancelSwap}>
                  Cancel swap
                </button>
                <button type="button" className="btn btn--secondary" onClick={onSkipAction}>
                  Skip action
                </button>
              </>
            ) : null}
          </div>
        </>
      ) : null}

      {isActionPhase && state.pendingAction === "Q" ? (
        <>
          <p className="action-panel__hint">
            {inStickMode
              ? "Stick mode: tap a matching face-down card on the table."
              : "Queen power: tap any face-down card on the table to peek at it. Tap the card again to hide it, then end your turn."}
          </p>
          <div className="action-panel__row">
            <button
              type="button"
              className={["btn", !inStickMode && "btn--primary"].filter(Boolean).join(" ")}
              onClick={onEnterSwapMode}
            >
              Peek a card
            </button>
            <button
              type="button"
              className={["btn", inStickMode && "btn--primary"].filter(Boolean).join(" ")}
              onClick={() => onEnterStickMode(currentPlayerIndex)}
            >
              Stick instead
            </button>
            {!inStickMode ? (
              <button type="button" className="btn btn--secondary" onClick={onSkipAction}>
                Skip peek
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      {canEndTurn ? (
        <>
          <p className="action-panel__hint">{showEndTurnHint}</p>
          <button type="button" className="btn btn--primary" onClick={onNextTurn}>
            End turn
          </button>
        </>
      ) : null}
    </div>
  );
}
