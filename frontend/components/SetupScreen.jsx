import { useEffect, useState } from "react";

const DEFAULT_NAMES = ["Alice", "Bob", "Charlie"];

export default function SetupScreen({ onStartLocal, onCreateRoom, onJoinRoom, error }) {
  const [mode, setMode] = useState("local");
  const [names, setNames] = useState(DEFAULT_NAMES);
  const [hostName, setHostName] = useState("Host");
  const [joinName, setJoinName] = useState("");
  const [roomCode, setRoomCode] = useState("");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("room")?.trim().toUpperCase();
    if (code) {
      setMode("join");
      setRoomCode(code);
    }
  }, []);

  function updateName(index, value) {
    setNames((prev) => prev.map((name, i) => (i === index ? value : name)));
  }

  function addPlayer() {
    if (names.length >= 6) return;
    setNames((prev) => [...prev, `Player ${prev.length + 1}`]);
  }

  function removePlayer() {
    if (names.length <= 2) return;
    setNames((prev) => prev.slice(0, -1));
  }

  function handleLocalSubmit(event) {
    event.preventDefault();
    const players = names.map((name, index) => ({
      id: `p${index + 1}`,
      name: name.trim() || `Player ${index + 1}`,
    }));
    onStartLocal(players);
  }

  function handleCreateSubmit(event) {
    event.preventDefault();
    onCreateRoom(hostName.trim() || "Host");
  }

  function handleJoinSubmit(event) {
    event.preventDefault();
    onJoinRoom(roomCode.trim().toUpperCase(), joinName.trim() || "Player");
  }

  return (
    <div className="screen setup">
      <div className="setup__panel">
        <p className="eyebrow">Card game</p>
        <h1>Cambio</h1>
        <p className="setup__lead">
          Play on one device, or create/join an online room for real multiplayer.
        </p>

        <div className="setup__tabs">
          <button
            type="button"
            className={["btn", mode === "local" && "btn--primary"].filter(Boolean).join(" ")}
            onClick={() => setMode("local")}
          >
            Local
          </button>
          <button
            type="button"
            className={["btn", mode === "create" && "btn--primary"].filter(Boolean).join(" ")}
            onClick={() => setMode("create")}
          >
            Create room
          </button>
          <button
            type="button"
            className={["btn", mode === "join" && "btn--primary"].filter(Boolean).join(" ")}
            onClick={() => setMode("join")}
          >
            Join room
          </button>
        </div>

        {mode === "local" ? (
          <form className="setup__form" onSubmit={handleLocalSubmit}>
            <div className="player-inputs">
              {names.map((name, index) => (
                <label className="field" key={index}>
                  <span>Player {index + 1}</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(event) => updateName(index, event.target.value)}
                    required
                    maxLength={24}
                  />
                </label>
              ))}
            </div>

            <div className="setup__actions">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={addPlayer}
                disabled={names.length >= 6}
              >
                + Add player
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={removePlayer}
                disabled={names.length <= 2}
              >
                − Remove player
              </button>
            </div>

            {error ? <p className="error">{error}</p> : null}

            <button type="submit" className="btn btn--primary btn--wide">
              Start local game
            </button>
          </form>
        ) : null}

        {mode === "create" ? (
          <form className="setup__form" onSubmit={handleCreateSubmit}>
            <label className="field">
              <span>Your name</span>
              <input
                type="text"
                value={hostName}
                onChange={(event) => setHostName(event.target.value)}
                required
                maxLength={24}
              />
            </label>
            {error ? <p className="error">{error}</p> : null}
            <button type="submit" className="btn btn--primary btn--wide">
              Create online room
            </button>
          </form>
        ) : null}

        {mode === "create" || mode === "join" ? (
          <p className="setup__note">
            Online mode: each player joins from their own device with the room code. The host
            starts when everyone is in.
          </p>
        ) : null}

        {mode === "join" ? (
          <form className="setup__form" onSubmit={handleJoinSubmit}>
            <label className="field">
              <span>Room code</span>
              <input
                type="text"
                value={roomCode}
                onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
                required
                maxLength={6}
                placeholder="ABC123"
              />
            </label>
            <label className="field">
              <span>Your name</span>
              <input
                type="text"
                value={joinName}
                onChange={(event) => setJoinName(event.target.value)}
                required
                maxLength={24}
              />
            </label>
            {error ? <p className="error">{error}</p> : null}
            <button type="submit" className="btn btn--primary btn--wide">
              Join room
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
