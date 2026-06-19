"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, getPlayerToken, getSessionMode, setPlayerToken, setSessionMode } from "@/lib/api";
import { flyCard, flyCardSwap, handSlotRect, rectFromElement } from "@/lib/cardFlight";
import SetupScreen from "@/components/SetupScreen";
import LobbyScreen from "@/components/LobbyScreen";
import GameScreen from "@/components/GameScreen";

function stripAuthFields(payload) {
  const next = { ...payload };
  delete next.playerToken;
  return next;
}

export default function CambioApp() {
  const [gameState, setGameState] = useState(null);
  const [error, setError] = useState("");
  const [pendingSwap, setPendingSwap] = useState(null);
  const [activePeek, setActivePeek] = useState(null);
  const [initialPeekCards, setInitialPeekCards] = useState([]);
  const [hiddenSlots, setHiddenSlots] = useState([]);
  const [hideDrawn, setHideDrawn] = useState(false);
  const [hideDiscardTop, setHideDiscardTop] = useState(false);
  const [stickModePlayerIndex, setStickModePlayerIndex] = useState(null);
  const [pendingStick, setPendingStick] = useState(null);
  const [seatPlayerIndex, setSeatPlayerIndex] = useState(0);
  const [lobby, setLobby] = useState(null);
  const [viewerPlayerId, setViewerPlayerId] = useState(null);
  const busyRef = useRef(false);

  const run = useCallback(async (action) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      setError("");
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      busyRef.current = false;
    }
  }, []);

  function clearPeek() {
    setActivePeek(null);
  }

  function discardTargetRect() {
    return rectFromElement(document.querySelector("[data-discard-target]"));
  }

  function drawTargetRect() {
    return rectFromElement(document.querySelector("[data-draw-target]"));
  }

  async function waitForPaint() {
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  function clearStickMode() {
    setStickModePlayerIndex(null);
    setPendingStick(null);
  }

  function handleEnterStickMode(playerIndex) {
    if (stickModePlayerIndex === playerIndex) {
      clearStickMode();
      return;
    }
    setPendingSwap(null);
    setActivePeek(null);
    setPendingStick(null);
    setStickModePlayerIndex(playerIndex);
  }

  function handleEnterSwapMode() {
    clearStickMode();
    setPendingSwap(null);
  }

  function handleStartLocal(players) {
    run(async () => {
      setSessionMode("local");
      setPlayerToken(null);
      const res = await api.setupGame(players);
      setViewerPlayerId(null);
      setLobby(null);
      setPendingSwap(null);
      setActivePeek(null);
      setInitialPeekCards([]);
      setHiddenSlots([]);
      setHideDrawn(false);
      setHideDiscardTop(false);
      setStickModePlayerIndex(null);
      setPendingStick(null);
      setSeatPlayerIndex(0);
      setGameState(stripAuthFields(res));
    });
  }

  function handleCreateRoom(hostName) {
    run(async () => {
      const res = await api.createRoom(hostName);
      setSessionMode("online");
      setPlayerToken(res.playerToken);
      setViewerPlayerId(res.playerId);
      setLobby(res.lobby);
      setGameState(null);
    });
  }

  function handleJoinRoom(roomCode, name) {
    run(async () => {
      const res = await api.joinRoom(roomCode, name);
      setSessionMode("online");
      setPlayerToken(res.playerToken);
      setViewerPlayerId(res.playerId);
      setLobby(res.lobby);
      setGameState(null);
    });
  }

  async function refreshLobby() {
    if (!lobby?.roomCode) return;
    try {
      const next = await api.getLobby(lobby.roomCode);
      if (next.status === "playing") {
        const state = await api.getState();
        setLobby(null);
        setGameState(state);
        if (state.viewerPlayerId) {
          setViewerPlayerId(state.viewerPlayerId);
        }
        return;
      }
      setLobby(next);
    } catch (err) {
      if (err.message?.toLowerCase().includes("room not found")) {
        setError(
          "This room no longer exists — the server may have restarted. Please create a new room."
        );
        setLobby(null);
        setPlayerToken(null);
        setSessionMode("local");
        return;
      }
      setError(err.message);
    }
  }

  function handleRefreshLobby() {
    refreshLobby();
  }

  function handleStartOnline() {
    if (!lobby?.roomCode) return;
    run(async () => {
      const res = await api.startRoom(lobby.roomCode);
      setLobby(null);
      setGameState(res.state);
    });
  }

  function handleNewGame() {
    setSessionMode("local");
    setPlayerToken(null);
    setGameState(null);
    setLobby(null);
    setViewerPlayerId(null);
    setPendingSwap(null);
    setActivePeek(null);
    setInitialPeekCards([]);
    setHiddenSlots([]);
    setHideDrawn(false);
    setHideDiscardTop(false);
    setStickModePlayerIndex(null);
    setPendingStick(null);
    setSeatPlayerIndex(0);
    setError("");
  }

  useEffect(() => {
    const token = getPlayerToken();
    if (getSessionMode() !== "online" || !token) return;

    setSessionMode("online");
    setPlayerToken(token);

    api
      .getState()
      .then((state) => {
        setGameState(state);
        if (state.viewerPlayerId) {
          setViewerPlayerId(state.viewerPlayerId);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!lobby || gameState) return undefined;

    const interval = window.setInterval(() => {
      refreshLobby();
    }, 2500);

    return () => window.clearInterval(interval);
  }, [lobby, gameState]);

  useEffect(() => {
    if (!gameState || gameState.mode !== "online") return undefined;

    const interval = window.setInterval(() => {
      api.getState().then((next) => {
        setGameState((prev) => {
          if (!prev || busyRef.current) return prev;
          return next;
        });
      }).catch(() => {});
    }, 2000);

    return () => window.clearInterval(interval);
  }, [gameState?.mode, gameState?.phase]);

  useEffect(() => {
    if (!gameState || gameState.mode === "online") return;

    const currentIndex = gameState.players.findIndex(
      (player) => player.id === gameState.currentPlayerId
    );
    if (currentIndex < 0) return;

    setSeatPlayerIndex(currentIndex);
    setStickModePlayerIndex(null);
    setPendingStick(null);
  }, [gameState?.currentPlayerId, gameState?.mode]);

  function handleDraw(sourceEl) {
    clearPeek();
    clearStickMode();
    run(async () => {
      const from =
        rectFromElement(sourceEl) ??
        rectFromElement(document.querySelector("[data-deck-target]"));
      const res = await api.draw();

      setHideDrawn(true);
      setGameState(res.state);
      await waitForPaint();

      const to = drawTargetRect();
      if (from && to && res.drawnCard) {
        await flyCard({ from, to, card: res.drawnCard, faceDown: true });
      }

      setHideDrawn(false);
    });
  }

  function handleTakeDiscard(sourceEl) {
    clearPeek();
    clearStickMode();
    if (!gameState.discardTop) return;

    const card = gameState.discardTop;
    const from = rectFromElement(sourceEl) ?? discardTargetRect();

    setHideDiscardTop(true);

    run(async () => {
      const res = await api.takeDiscard();
      setHideDrawn(true);
      setGameState(res.state);
      await waitForPaint();

      const to = drawTargetRect();
      if (from && to && card) {
        await flyCard({ from, to, card, faceDown: false });
      }

      setHideDiscardTop(false);
      setHideDrawn(false);
    });
  }

  function handleCallCambio(callerId) {
    clearPeek();
    run(async () => {
      const res = await api.callCambio(callerId);
      setGameState(res.state);
    });
  }

  async function animatePenaltyCards(penaltyCards, penaltyPlayerIndex, deckRect, state) {
    if (!penaltyCards.length || penaltyPlayerIndex === null || penaltyPlayerIndex === undefined) {
      return;
    }

    await waitForPaint();
    const penaltyStartIndex =
      state.players[penaltyPlayerIndex].hand.length - penaltyCards.length;

    for (let i = 0; i < penaltyCards.length; i += 1) {
      const slotIndex = penaltyStartIndex + i;
      setHiddenSlots((prev) => [...prev, { playerIndex: penaltyPlayerIndex, cardIndex: slotIndex }]);
      await waitForPaint();
      const to = handSlotRect(penaltyPlayerIndex, slotIndex);
      await flyCard({
        from: deckRect,
        to,
        card: penaltyCards[i],
        faceDown: true,
      });
      setHiddenSlots((prev) =>
        prev.filter(
          (slot) =>
            !(slot.playerIndex === penaltyPlayerIndex && slot.cardIndex === slotIndex)
        )
      );
    }
  }

  function handleStickSelect(cardOwnerIndex, cardIndex, stickerIndex) {
    clearPeek();
    if (!gameState?.discardTop) return;

    setPendingStick({ cardOwnerIndex, cardIndex, stickerIndex });
  }

  function handleCancelStick() {
    setPendingStick(null);
  }

  function handleConfirmStick() {
    if (!pendingStick || !gameState) return;

    const { cardOwnerIndex, cardIndex, stickerIndex } = pendingStick;
    const sourceEl = document.querySelector(`[data-hand-slot="${cardOwnerIndex}-${cardIndex}"]`);
    setPendingStick(null);
    executeStick(cardOwnerIndex, cardIndex, stickerIndex, sourceEl);
  }

  function executeStick(cardOwnerIndex, cardIndex, stickerIndex, sourceEl) {
    clearPeek();
    const owner = gameState.players[cardOwnerIndex];
    if (!owner || !gameState.discardTop) return;

    const handRect = rectFromElement(sourceEl) ?? handSlotRect(cardOwnerIndex, cardIndex);
    const discardRect = discardTargetRect();
    const deckRect = rectFromElement(document.querySelector("[data-deck-target]"));

    run(async () => {
      const res = await api.stick(cardOwnerIndex, cardIndex, stickerIndex);
      const { success, stickCard, penaltyCards, penaltyPlayerIndex } = res;

      setHiddenSlots([{ playerIndex: cardOwnerIndex, cardIndex }]);

      if (success) {
        await flyCard({
          from: handRect,
          to: discardRect,
          card: stickCard,
          faceDown: false,
        });
        setHiddenSlots([]);
        setGameState(res.state);
        clearStickMode();

        if (penaltyCards.length) {
          await animatePenaltyCards(penaltyCards, penaltyPlayerIndex, deckRect, res.state);
        }
        return;
      }

      await flyCard({
        from: handRect,
        to: discardRect,
        card: stickCard,
        faceDown: false,
      });
      await new Promise((resolve) => window.setTimeout(resolve, 700));
      await flyCard({
        from: discardRect,
        to: handRect,
        card: stickCard,
        faceDown: false,
      });
      setHiddenSlots([]);
      setGameState(res.state);
      clearStickMode();
      await animatePenaltyCards(penaltyCards, penaltyPlayerIndex, deckRect, res.state);
    });
  }

  function handleDiscard(discardIndex, sourceEl) {
    clearPeek();
    const currentPlayer = gameState.players.find((p) => p.id === gameState.currentPlayerId);
    if (!currentPlayer) return;

    const playerIndex = gameState.players.findIndex((p) => p.id === gameState.currentPlayerId);
    const isDrawnDiscard = discardIndex === currentPlayer.hand.length;
    const handRect = rectFromElement(sourceEl);
    const discardRect = discardTargetRect();
    const drawRect = drawTargetRect();

    run(async () => {
      if (isDrawnDiscard) {
        setHideDrawn(true);
        await flyCard({
          from: handRect ?? drawRect,
          to: discardRect,
          card: gameState.drawnCard,
          faceDown: false,
        });
      } else {
        setHiddenSlots([{ playerIndex, cardIndex: discardIndex }]);
        setHideDrawn(true);

        await Promise.all([
          flyCard({
            from: handRect,
            to: discardRect,
            card: null,
            faceDown: true,
          }),
          flyCard({
            from: drawRect,
            to: handRect,
            card: gameState.drawnCard,
            faceDown: true,
          }),
        ]);
      }

      const res = await api.decide(discardIndex);
      setPendingSwap(null);
      setHiddenSlots([]);
      setHideDrawn(false);
      clearStickMode();
      setPendingStick(null);
      setGameState(res.state);
      if (res.state?.phase === "action" && res.state?.pendingAction === "J") {
        handleEnterSwapMode();
      }
    });
  }

  function handleDiscardDrawn(sourceEl) {
    const currentPlayer = gameState?.players.find((p) => p.id === gameState.currentPlayerId);
    if (!currentPlayer) return;
    handleDiscard(currentPlayer.hand.length, sourceEl);
  }

  function handleSwapSelect(playerIndex, cardIndex) {
    clearPeek();
    clearStickMode();
    if (!pendingSwap) {
      setPendingSwap({ playerIndex, cardIndex });
      return;
    }

    if (pendingSwap.playerIndex === playerIndex && pendingSwap.cardIndex === cardIndex) {
      setPendingSwap(null);
      return;
    }

    const first = pendingSwap;
    const second = { playerIndex, cardIndex };

    run(async () => {
      const fromA = handSlotRect(first.playerIndex, first.cardIndex);
      const fromB = handSlotRect(second.playerIndex, second.cardIndex);

      try {
        const res = await api.action("J", [
          first.playerIndex,
          first.cardIndex,
          second.playerIndex,
          second.cardIndex,
        ]);
        setPendingSwap(null);
        setGameState(res.state);

        if (fromA && fromB) {
          setHiddenSlots([
            { playerIndex: first.playerIndex, cardIndex: first.cardIndex },
            { playerIndex: second.playerIndex, cardIndex: second.cardIndex },
          ]);
          await flyCardSwap({
            fromA,
            toA: fromB,
            fromB,
            toB: fromA,
            faceDown: true,
          });
        }
      } finally {
        setHiddenSlots([]);
      }
    });
  }

  function handlePeek(targetPlayerIndex, cardIndex) {
    if (activePeek) return;

    const peekerIndex = gameState.players.findIndex(
      (player) => player.id === gameState.currentPlayerId
    );

    run(async () => {
      const res = await api.action("Q", [peekerIndex, targetPlayerIndex, cardIndex]);
      if (res.peekedCard) {
        setActivePeek({
          playerIndex: targetPlayerIndex,
          cardIndex,
          card: res.peekedCard,
        });
      }
      setGameState(res.state);
    });
  }

  function handleSkipAction() {
    clearPeek();
    clearStickMode();
    run(async () => {
      const res = await api.skipAction();
      setPendingSwap(null);
      setHiddenSlots([]);
      setGameState(res.state);
    });
  }

  function handleNextTurn() {
    clearPeek();
    clearStickMode();
    run(async () => {
      const res = await api.nextTurn();
      setPendingSwap(null);
      setHiddenSlots([]);
      setGameState(res.state);
    });
  }

  function handleInitialPeek(cardIndex) {
    const currentPlayer = gameState.players.find((p) => p.id === gameState.currentPlayerId);
    if (currentPlayer?.initialPeeks?.includes(cardIndex)) return;

    if ((currentPlayer?.initialPeeks?.length ?? 0) >= 2) {
      setError("You can only peek at 2 cards");
      return;
    }

    run(async () => {
      const res = await api.initialPeek(cardIndex);
      if (res.peekedCard) {
        setInitialPeekCards((prev) =>
          [...prev, { cardIndex, card: res.peekedCard }].sort((a, b) => a.cardIndex - b.cardIndex)
        );
      }
      setGameState(res.state);
    });
  }

  function handleFinishInitialPeek() {
    clearPeek();
    setInitialPeekCards([]);
    run(async () => {
      const res = await api.finishInitialPeek();
      setGameState(res.state);
    });
  }

  if (lobby && !gameState) {
    return (
      <LobbyScreen
        lobby={lobby}
        isHost={lobby.hostPlayerId === viewerPlayerId}
        onStart={handleStartOnline}
        onRefresh={handleRefreshLobby}
        error={error}
      />
    );
  }

  if (!gameState) {
    return (
      <SetupScreen
        onStartLocal={handleStartLocal}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        error={error}
      />
    );
  }

  return (
    <GameScreen
      state={gameState}
      error={error}
      pendingSwap={pendingSwap}
      pendingStick={pendingStick}
      activePeek={activePeek}
      initialPeekCards={initialPeekCards}
      hiddenSlots={hiddenSlots}
      hideDrawn={hideDrawn}
      hideDiscardTop={hideDiscardTop}
      stickModePlayerIndex={stickModePlayerIndex}
      seatPlayerIndex={seatPlayerIndex}
      onSeatChange={(index) => {
        setSeatPlayerIndex(index);
        clearStickMode();
      }}
      onClearPeek={clearPeek}
      onNewGame={handleNewGame}
      onDraw={handleDraw}
      onTakeDiscard={handleTakeDiscard}
      onCallCambio={handleCallCambio}
      onStickSelect={handleStickSelect}
      onConfirmStick={handleConfirmStick}
      onCancelStick={handleCancelStick}
      onEnterStickMode={handleEnterStickMode}
      onEnterSwapMode={handleEnterSwapMode}
      onCancelStickMode={clearStickMode}
      onDiscard={handleDiscard}
      onSwapSelect={handleSwapSelect}
      onPeek={handlePeek}
      onSkipAction={handleSkipAction}
      onNextTurn={handleNextTurn}
      onCancelSwap={() => {
        setPendingSwap(null);
        handleEnterSwapMode();
      }}
      onInitialPeek={handleInitialPeek}
      onFinishInitialPeek={handleFinishInitialPeek}
      onDiscardDrawn={handleDiscardDrawn}
    />
  );
}
