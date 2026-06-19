import { useState } from "react";

function inviteLink(roomCode) {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.searchParams.set("room", roomCode);
  url.hash = "";
  return url.toString();
}

export default function LobbyScreen({ lobby, isHost, onStart, onRefresh, error }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(lobby.roomCode);

  async function handleCopyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="screen setup">
      <div className="setup__panel">
        <p className="eyebrow">Online room</p>
        <h1>{lobby.roomCode}</h1>
        <p className="setup__lead">
          Send friends the link or code below. Need 2–6 players before starting.
        </p>

        <div className="lobby-invite">
          <input className="lobby-invite__input" type="text" readOnly value={link} />
          <button type="button" className="btn btn--ghost" onClick={handleCopyLink}>
            {copied ? "Copied!" : "Copy link"}
          </button>
        </div>

        <ul className="lobby-list">
          {lobby.players.map((player) => (
            <li key={player.id} className="lobby-list__item">
              <span>{player.name}</span>
              {player.isHost ? <span className="phase-badge">Host</span> : null}
            </li>
          ))}
        </ul>

        {error ? <p className="error">{error}</p> : null}

        <div className="setup__actions">
          <button type="button" className="btn btn--ghost" onClick={onRefresh}>
            Refresh
          </button>
          {isHost ? (
            <button
              type="button"
              className="btn btn--primary"
              onClick={onStart}
              disabled={lobby.players.length < 2}
            >
              Start game
            </button>
          ) : (
            <span className="phase-badge">Waiting for host to start…</span>
          )}
        </div>
      </div>
    </div>
  );
}
