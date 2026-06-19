import Card from "@/components/Card";
import InlinePeekCard from "@/components/InlinePeekCard";
import HandRevealCard from "@/components/HandRevealCard";
import { handScore, viewerCanPlay } from "@/lib/game";

export default function PlayerArea({
  player,
  playerIndex,
  state,
  layout = "opponent",
  isViewer = false,
  seatPlayerIndex = 0,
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
}) {
  const isCurrent = state.currentPlayerId === player.id;
  const isCambioCaller =
    state.cambioCalledBy !== null && state.players[state.cambioCalledBy]?.id === player.id;

  const showScore =
    state.phase === "game_over" && player.hand.every((card) => card !== null);

  const peekCardsByIndex = Object.fromEntries(
    (initialPeekCards ?? []).map((peek) => [peek.cardIndex, peek.card])
  );

  const showDrawSlot =
    isCurrent &&
    isViewer &&
    (state.phase === "draw" || state.phase === "player_turn" || state.phase === "decide");

  const stickAvailable =
    state.discardTop && state.phase !== "initial_peek" && state.phase !== "game_over";

  const inStickMode = stickModePlayerIndex !== null;
  const isSticker = stickModePlayerIndex === playerIndex;

  const currentPlayerIndex = state.players.findIndex((p) => p.id === state.currentPlayerId);

  const seatedPlayerCanPlay = viewerCanPlay(state, seatPlayerIndex);

  const viewerIsTurnPlayer = seatedPlayerCanPlay;

  const turnPlayerStickInstead =
    inStickMode && stickModePlayerIndex === currentPlayerIndex;

  const canJackSwap =
    state.phase === "action" &&
    state.pendingAction === "J" &&
    viewerIsTurnPlayer &&
    !turnPlayerStickInstead &&
    !inStickMode;

  const canQueenPeek =
    state.phase === "action" &&
    state.pendingAction === "Q" &&
    viewerIsTurnPlayer &&
    !turnPlayerStickInstead &&
    !inStickMode;

  const canStickSelect = inStickMode && stickAvailable;

  const showStickButton = isViewer && stickAvailable;

  return (
    <div
      className={[
        "player",
        layout === "viewer" && "player--viewer",
        layout === "opponent" && "player--opponent",
        isCurrent && "player--active",
        isCambioCaller && "player--cambio",
        isSticker && "player--sticking",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="player__meta">
        <span className="player__name">
          {player.name}
          {isViewer ? <span className="player__you-tag">You</span> : null}
        </span>
        {showStickButton ? (
          <button
            type="button"
            className={[
              "btn",
              isSticker ? "btn--primary" : "btn--secondary",
              "btn--stick",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onEnterStickMode(playerIndex)}
          >
            {isSticker ? "Cancel stick" : "Stick"}
          </button>
        ) : null}
        {showScore ? <span className="player-score">{handScore(player.hand)} pts</span> : null}
      </div>

      <div className="player__hand">
        {player.hand.map((card, cardIndex) => {
          const isActivePeek =
            activePeek?.playerIndex === playerIndex && activePeek?.cardIndex === cardIndex;

          if (isActivePeek) {
            return (
              <InlinePeekCard
                key={cardIndex}
                card={activePeek.card}
                onHide={onClearPeek}
              />
            );
          }

          const revealedCard = peekCardsByIndex[cardIndex];
          if (state.phase === "initial_peek" && isCurrent && revealedCard) {
            return <HandRevealCard key={cardIndex} card={revealedCard} />;
          }

          const faceDown = state.phase !== "game_over";
          const debugReveal = state.mode !== "online";
          const selected =
            (pendingSwap?.playerIndex === playerIndex && pendingSwap?.cardIndex === cardIndex) ||
            (pendingStick?.cardOwnerIndex === playerIndex &&
              pendingStick?.cardIndex === cardIndex);
          const hidden = hiddenSlots?.some(
            (slot) => slot.playerIndex === playerIndex && slot.cardIndex === cardIndex
          );

          let onClick;
          if (state.phase === "initial_peek" && isCurrent) {
            onClick = () => onInitialPeek(cardIndex);
          } else if (canStickSelect && (faceDown || card === null)) {
            onClick = () => onStickSelect(playerIndex, cardIndex, stickModePlayerIndex);
          } else if (canJackSwap) {
            onClick = () => onSwapSelect(playerIndex, cardIndex);
          } else if (!activePeek && canQueenPeek) {
            onClick = () => onPeek(playerIndex, cardIndex);
          } else if (
            state.phase === "decide" &&
            isCurrent &&
            isViewer &&
            state.drawnCard &&
            !inStickMode
          ) {
            onClick = (event) => onDiscard(cardIndex, event.currentTarget);
          }

          return (
            <Card
              key={cardIndex}
              card={card}
              faceDown={faceDown || card === null}
              debugReveal={debugReveal}
              selected={selected}
              hidden={hidden}
              small={layout === "opponent"}
              dataSlot={`${playerIndex}-${cardIndex}`}
              onClick={onClick}
            />
          );
        })}

        {showDrawSlot ? (
          <div
            data-draw-target
            className={[
              "player__draw-slot",
              state.phase === "decide" && state.drawnCard
                ? "player__draw-slot--filled"
                : "player__draw-slot--empty",
            ].join(" ")}
          >
            {state.phase === "decide" && state.drawnCard ? (
              <Card
                card={state.drawnCard}
                hidden={hideDrawn}
                onClick={(event) =>
                  onDiscardDrawn(
                    event.currentTarget.closest("[data-draw-target]") ?? event.currentTarget
                  )
                }
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
