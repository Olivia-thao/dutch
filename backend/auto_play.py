import random
import time

from game import setup_game, draw_card, player_decides, perform_action, skip_action, next_turn, call_cambio
from player import Player


def auto_play(num_players=3, seed=None, pause=0.5):
    if seed is not None:
        random.seed(seed)

    players = [Player(f"p{i+1}", f"Player{i+1}") for i in range(num_players)]
    gs = setup_game(players)

    turn_count = 0
    # Run until game over or deck exhausted
    while gs.phase != 'game_over' and (gs.deck.cards or gs.drawn_card is not None):
        turn_count += 1
        cp = gs.current_player()
        print(f"\n=== Turn {turn_count}: {cp.name} ===")

        # Draw
        drawn = draw_card(gs)
        time.sleep(pause)

        # Random decision: keep or reject
        keep = random.choice([True, False])
        if keep:
            discard_index = random.randrange(0, len(cp.hand)) if cp.hand else 0
        else:
            discard_index = len(cp.hand)

        action_type, discard_card = player_decides(gs, discard_index)
        print(f"Decision: keep={keep}, discard={serialize_card(discard_card)}")
        time.sleep(pause)

        # If an action is available, perform a reasonable automatic action
        if action_type:
            print(f"Auto-performing action {action_type}")
            if action_type == 'Q':
                peeker_idx = gs.current_player_index
                # pick a random target (could be self)
                target_idx = random.randrange(0, len(gs.players))
                card_idx = random.randrange(0, len(gs.players[target_idx].hand))
                result = perform_action(gs, 'Q', (peeker_idx, target_idx, card_idx))
                print(f"Peek returned: {serialize_card(result)}")
            elif action_type == 'J':
                p1 = random.randrange(0, len(gs.players))
                p2 = random.randrange(0, len(gs.players))
                c1 = random.randrange(0, len(gs.players[p1].hand))
                c2 = random.randrange(0, len(gs.players[p2].hand))
                result = perform_action(gs, 'J', (p1, c1, p2, c2))
                print(f"Swap result: {result}")
            else:
                skip_action(gs)
        else:
            # maybe randomly call cambio with small chance
            if gs.cambio_called_by is None and random.random() < 0.03:
                call_cambio(gs, gs.current_player_index)

        # If cambio was called earlier, occasionally trigger it again to ensure end
        if gs.cambio_called_by is not None and random.random() < 0.02:
            print("(auto) advancing to next turn toward cambio end")

        # Advance
        next_turn(gs)
        time.sleep(pause)

        # Safety: prevent infinite loop
        if turn_count > 1000:
            print("Stopping after 1000 turns (safety)")
            break

    print("\n=== Game finished ===")
    print(f"Winner: {gs.winner}")


def serialize_card(card):
    if card is None:
        return None
    return {"suit": card.suit, "rank": card.rank}


if __name__ == '__main__':
    auto_play(num_players=3, seed=42, pause=0.15)
