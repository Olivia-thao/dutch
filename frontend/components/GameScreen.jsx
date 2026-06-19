import Card from "@/components/Card";
import PlayerArea from "@/components/PlayerArea";
import ActionPanel from "@/components/ActionPanel";
import GameOver from "@/components/GameOver";
import { getViewerPlayerIndex, viewerCanPlay } from "@/lib/game";

export default function GameScreen({
  state,
  error,
  pendingSwap,
  pendingStick,
  activePeek,
  initialPeekCards,
  hiddenSlots,
  hideDrawn,
  hideDiscardTop,
  stickModePlayerIndex,
  seatPlayerIndex,
  onSeatChange,
  onClearPeek,
  onNewGame,
  onDraw,
  onTakeDiscard,
  onCallCambio,
  onStickSelect,
  onConfirmStick,
  onCancelStick,
  onDiscard,
  onSwapSelect,
  onPeek,
  onSkipAction,
  onNextTurn,
  onCancelSwap,
  onInitialPeek,
  onFinishInitialPeek,
  onDiscardDrawn,
  onEnterStickMode,
  onEnterSwapMode,
  onCancelStickMode,
}) {
  const cambioCaller =
    state.cambioCalledBy !== null ? state.players[state.cambioCalledBy]?.name : null;

  const canDrawPhase = state.phase === "player_turn" || state.phase === "draw";
  const seatedPlayerCanPlay = viewerCanPlay(state, seatPlayerIndex);
  const canDraw = canDrawPhase && seatedPlayerCanPlay;
  const canTakeDiscard = canDraw && state.discardTop;

  const viewerPlayerIndex = getViewerPlayerIndex(
    state,
    stickModePlayerIndex,
    seatPlayerIndex
  );
  const viewerPlayer = state.players[viewerPlayerIndex];

  const playerAreaProps = (player, index, layout, isViewer) => ({
    player,
    playerIndex: index,
    state,
    layout,
    isViewer,
    seatPlayerIndex,
    pendingSwap,
    pendingStick,
    activePeek,
    initialPeekCards,
    hiddenSlots,
    hideDrawn,
    stickModePlayerIndex,
    onClearPeek,
    onDiscard,
    onDiscardDrawn,
    onStickSelect,
    onEnterStickMode,
    onSwapSelect,
    onPeek,
    onInitialPeek,
  });

  return (
    <div className="game">
      <header className="game__header">
        <div>
          <p className="eyebrow">Cambio</p>
          <h1>Table</h1>
        </div>
        <div className="game__stats">
          <span>Deck: {state.deckSize}</span>
          {cambioCaller ? <span className="cambio-tag">Cambio by {cambioCaller}</span> : null}
        </div>
        <button type="button" className="btn btn--ghost" onClick={onNewGame}>
          New game
        </button>
      </header>

      {state.mode !== "online" && state.phase !== "game_over" ? (
        <div className="seat-picker">
          <span className="seat-picker__label">Playing as</span>
          <div className="seat-picker__options">
            {state.players.map((player, index) => (
              <button
                key={player.id}
                type="button"
                className={[
                  "btn",
                  "btn--ghost",
                  "btn--tiny",
                  index === seatPlayerIndex && "btn--active",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => onSeatChange(index)}
              >
                {player.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="table">
        <div className="table__center">
          <div
            className={`pile pile--deck ${canDraw ? "pile--takeable" : ""}`}
            data-deck-target
            onClick={canDraw ? (event) => onDraw(event.currentTarget) : undefined}
            onKeyDown={
              canDraw
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onDraw(event.currentTarget);
                    }
                  }
                : undefined
            }
            role={canDraw ? "button" : undefined}
            tabIndex={canDraw ? 0 : undefined}
            title={canDraw ? "Draw from deck" : "Draw pile"}
          >
            <div className="pile__count">{state.deckSize}</div>
            <span className="pile__label">Deck</span>
          </div>
          <div
            className={`pile pile--discard ${canTakeDiscard ? "pile--takeable" : ""}`}
            data-discard-target
            onClick={
              canTakeDiscard
                ? (event) =>
                    onTakeDiscard(
                      event.currentTarget.querySelector(".pile__discard-slot") ??
                        event.currentTarget
                    )
                : undefined
            }
            onKeyDown={
              canTakeDiscard
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onTakeDiscard(
                        event.currentTarget.querySelector(".pile__discard-slot") ??
                          event.currentTarget
                      );
                    }
                  }
                : undefined
            }
            role={canTakeDiscard ? "button" : undefined}
            tabIndex={canTakeDiscard ? 0 : undefined}
            title={canTakeDiscard ? "Take top discard card" : "Discard pile"}
          >
            <div className="pile__discard-slot">
              {state.discardTop ? (
                <Card card={state.discardTop} small hidden={hideDiscardTop} />
              ) : (
                <div className="pile__empty">Empty</div>
              )}
            </div>
            <span className="pile__label">Discard</span>
          </div>
        </div>

        <div className="table__layout">
          {state.players.length > 1 ? (
            <div className="table__opponents">
              {state.players.map((player, index) =>
                index === viewerPlayerIndex ? null : (
                  <PlayerArea
                    key={player.id}
                    {...playerAreaProps(player, index, "opponent", false)}
                  />
                )
              )}
            </div>
          ) : null}

          {viewerPlayer ? (
            <div className="table__viewer">
              <PlayerArea
                key={viewerPlayer.id}
                {...playerAreaProps(viewerPlayer, viewerPlayerIndex, "viewer", true)}
              />
            </div>
          ) : null}
        </div>
      </div>

      {state.phase === "game_over" ? (
        <GameOver state={state} onNewGame={onNewGame} />
      ) : (
        <ActionPanel
          state={state}
          error={error}
          seatPlayerIndex={seatPlayerIndex}
          stickModePlayerIndex={stickModePlayerIndex}
          onDraw={onDraw}
          onTakeDiscard={onTakeDiscard}
          onCallCambio={onCallCambio}
          onSkipAction={onSkipAction}
          onNextTurn={onNextTurn}
          onCancelSwap={onCancelSwap}
          onFinishInitialPeek={onFinishInitialPeek}
          onEnterStickMode={onEnterStickMode}
          onEnterSwapMode={onEnterSwapMode}
          onCancelStickMode={onCancelStickMode}
        />
      )}

      {pendingSwap ? (
        <div className="swap-banner">
          Selected card {pendingSwap.cardIndex + 1} from{" "}
          {state.players[pendingSwap.playerIndex].name}. Pick a second card — yours or
          another player&apos;s.
        </div>
      ) : null}

      {pendingStick ? (
        <div className="stick-confirm-banner">
          <p>
            <strong>{state.players[pendingStick.stickerIndex].name}</strong> claims{" "}
            {pendingStick.cardOwnerIndex === pendingStick.stickerIndex ? (
              "their"
            ) : (
              <>{state.players[pendingStick.cardOwnerIndex].name}&apos;s</>
            )}{" "}
            card {pendingStick.cardIndex + 1} matches {state.discardTop?.rank} on discard.
          </p>
          <div className="action-panel__row">
            <button type="button" className="btn btn--primary" onClick={onConfirmStick}>
              Confirm stick
            </button>
            <button type="button" className="btn btn--ghost" onClick={onCancelStick}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {stickModePlayerIndex !== null && !pendingStick ? (
        <div className="stick-banner">
          {state.players[stickModePlayerIndex].name} is sticking — tap any card on the table,
          then confirm it matches {state.discardTop?.rank ?? "the discard"}.
        </div>
      ) : null}
    </div>
  );
}
