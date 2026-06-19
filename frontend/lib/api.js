const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

let playerToken = null;
let sessionMode = "local";

export function setSessionMode(mode) {
  sessionMode = mode;
  if (typeof window !== "undefined") {
    if (mode) {
      sessionStorage.setItem("cambio_mode", mode);
    } else {
      sessionStorage.removeItem("cambio_mode");
    }
  }
}

export function getSessionMode() {
  if (typeof window !== "undefined") {
    return sessionStorage.getItem("cambio_mode") || sessionMode || "local";
  }
  return sessionMode || "local";
}

export function setPlayerToken(token) {
  playerToken = token;
  if (typeof window !== "undefined") {
    if (token) {
      sessionStorage.setItem("cambio_token", token);
    } else {
      sessionStorage.removeItem("cambio_token");
    }
  }
}

export function getPlayerToken() {
  if (getSessionMode() !== "online") return null;
  if (playerToken) return playerToken;
  if (typeof window !== "undefined") {
    return sessionStorage.getItem("cambio_token");
  }
  return null;
}

async function request(path, options = {}) {
  const token = getPlayerToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-Player-Token": token } : {}),
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function unwrapState(data) {
  if (data.state) {
    return { ...data.state, _meta: data };
  }
  return data;
}

export const api = {
  createRoom(hostName) {
    return request("/api/rooms", {
      method: "POST",
      body: JSON.stringify({ hostName }),
    });
  },

  joinRoom(roomCode, name) {
    return request(`/api/rooms/${roomCode}/join`, {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  getLobby(roomCode) {
    return request(`/api/rooms/${roomCode}`);
  },

  startRoom(roomCode) {
    return request(`/api/rooms/${roomCode}/start`, { method: "POST" });
  },

  setupGame(players) {
    return request("/api/game/setup", {
      method: "POST",
      body: JSON.stringify({ players }),
    });
  },

  async getState() {
    const data = await request("/api/game/state");
    return unwrapState(data);
  },

  async draw() {
    const data = await request("/api/turn/draw", { method: "POST" });
    return { ...data, state: unwrapState(data) };
  },

  async takeDiscard() {
    const data = await request("/api/turn/take-discard", { method: "POST" });
    return { ...data, state: unwrapState(data) };
  },

  async stick(cardOwnerIndex, cardIndex, stickerIndex) {
    const data = await request("/api/turn/stick", {
      method: "POST",
      body: JSON.stringify({
        card_owner_index: cardOwnerIndex,
        card_index: cardIndex,
        sticker_index: stickerIndex,
      }),
    });
    return { ...data, state: unwrapState(data) };
  },

  async decide(discardIndex) {
    const data = await request("/api/turn/decide", {
      method: "POST",
      body: JSON.stringify({ discard_index: discardIndex }),
    });
    return { ...data, state: unwrapState(data) };
  },

  async action(actionType, playerAction) {
    const data = await request("/api/turn/action", {
      method: "POST",
      body: JSON.stringify({ action_type: actionType, player_action: playerAction }),
    });
    return { ...data, state: unwrapState(data) };
  },

  async skipAction() {
    const data = await request("/api/turn/skip-action", { method: "POST" });
    return { ...data, state: unwrapState(data) };
  },

  async nextTurn() {
    const data = await request("/api/turn/next", { method: "POST" });
    return { ...data, state: unwrapState(data) };
  },

  async callCambio(callerId) {
    const data = await request("/api/game/call-cambio", {
      method: "POST",
      body: JSON.stringify({ caller_id: callerId }),
    });
    return { ...data, state: unwrapState(data) };
  },

  async initialPeek(cardIndex) {
    const data = await request("/api/game/initial-peek", {
      method: "POST",
      body: JSON.stringify({ card_index: cardIndex }),
    });
    return { ...data, state: unwrapState(data) };
  },

  async finishInitialPeek() {
    const data = await request("/api/game/finish-initial-peek", { method: "POST" });
    return { ...data, state: unwrapState(data) };
  },
};
