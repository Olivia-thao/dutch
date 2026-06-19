import { handScore } from "@/lib/game";

export default function GameOver({ state, onNewGame }) {
  const winnerName = state.winner
    ? state.players.find((player) => player.id === state.winner)?.name
    : null;

  const scores = state.players
    .map((player) => ({
      name: player.name,
      score: handScore(player.hand),
      isWinner: player.id === state.winner,
    }))
    .sort((a, b) => a.score - b.score);

  return (
    <div className="game-over">
      <h2>{winnerName ? `${winnerName} wins!` : "Game over"}</h2>
      <ul className="scoreboard">
        {scores.map((row) => (
          <li key={row.name} className={row.isWinner ? "scoreboard__winner" : undefined}>
            <span>{row.name}</span>
            <span>{row.score} pts</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn--primary" onClick={onNewGame}>
        Play again
      </button>
    </div>
  );
}
