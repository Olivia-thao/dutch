from card import Card
from deck import Deck
from player import Player
from gameState import GameState

# ==================== PHASE 1: SETUP ====================
def setup_game(players):
    """Initialize the game: create deck, shuffle, deal 4 cards to each player"""

    deck = Deck()
    deck.shuffle()

    game_state = GameState(players, deck)
    for _ in range(4):
        for player in players:
            player.hand.append(deck.draw())
    
    game_state.phase = 'initial_peek'
    return game_state


INITIAL_PEEKS_REQUIRED = 2


def peek_initial_card(game_state, card_index):
    """Let the current player peek at one of their cards before the game starts."""
    if game_state.phase != 'initial_peek':
        raise ValueError("Not in initial peek phase")

    player = game_state.current_player()
    if not (0 <= card_index < len(player.hand)):
        raise ValueError("Invalid card index")

    if card_index not in player.initial_peeks:
        if len(player.initial_peeks) >= INITIAL_PEEKS_REQUIRED:
            raise ValueError("Already peeked at 2 cards")
        player.initial_peeks.append(card_index)

    return player.hand[card_index]


def finish_initial_peek(game_state):
    """Move to the next player's peek turn, or start the game when everyone is done."""
    if game_state.phase != 'initial_peek':
        raise ValueError("Not in initial peek phase")

    next_index = game_state.current_player_index + 1
    if next_index >= len(game_state.players):
        game_state.current_player_index = 0
        game_state.phase = 'player_turn'
    else:
        game_state.current_player_index = next_index

    return True

# ==================== PHASE 2: DRAW ====================
def draw_card(game_state):
    """Current player draws a card from the deck"""
    if game_state.phase not in ('player_turn', 'draw'):
        raise ValueError("Cannot draw in the current phase")

    current_player = game_state.current_player()
    drawn_card = game_state.deck.draw()
    
    if drawn_card:
        game_state.drawn_card = drawn_card
        game_state.clear_pending_action()
        # Only show to the player who drew it
        print(f"[{current_player.name}] drew: {drawn_card.rank} of {drawn_card.suit}")
        game_state.phase = 'decide'
        return drawn_card
    else:
        print("Deck is empty! Game over.")
        return None


def take_discard_card(game_state):
    """Take the top discard card instead of drawing from the deck."""
    if game_state.phase in ('initial_peek', 'game_over'):
        raise ValueError("Cannot take discard in the current phase")
    if game_state.phase not in ('player_turn', 'draw'):
        raise ValueError("Cannot take discard in the current phase")
    if not game_state.discard_pile:
        raise ValueError("Discard pile is empty")

    drawn_card = game_state.discard_pile.pop()
    game_state.drawn_card = drawn_card
    game_state.clear_pending_action()
    current_player = game_state.current_player()
    print(f"[{current_player.name}] took from discard: {drawn_card.rank} of {drawn_card.suit}")
    game_state.phase = 'decide'
    return drawn_card


def stick_card(game_state, card_owner_index, card_index, sticker_index):
    """Match a hand card's rank with the top discard.

    Correct on own card: card to discard, no penalty.
    Correct on another player's card: card to discard, owner draws 2 penalty cards.
    Wrong: card stays in place, sticker draws 2 penalty cards.
    """
    if game_state.phase in ('initial_peek', 'game_over'):
        raise ValueError("Cannot stick in the current phase")
    if not game_state.discard_pile:
        raise ValueError("Discard pile is empty")

    if not (0 <= card_owner_index < len(game_state.players)):
        raise ValueError("Invalid card owner index")
    if not (0 <= sticker_index < len(game_state.players)):
        raise ValueError("Invalid sticker index")

    owner = game_state.players[card_owner_index]
    sticker = game_state.players[sticker_index]
    if not (0 <= card_index < len(owner.hand)):
        raise ValueError("Invalid card index")

    top = game_state.top_discard()
    card = owner.hand[card_index]
    matches = str(card.rank) == str(top.rank)

    if matches:
        owner.hand.pop(card_index)
        game_state.discard_pile.append(card)
        penalty = []
        penalty_player_index = None
        if card_owner_index != sticker_index:
            penalty_player_index = card_owner_index
            for _ in range(2):
                drawn = game_state.deck.draw()
                if drawn:
                    owner.hand.append(drawn)
                    penalty.append(drawn)
        return True, card, penalty, penalty_player_index

    penalty = []
    for _ in range(2):
        drawn = game_state.deck.draw()
        if drawn:
            sticker.hand.append(drawn)
            penalty.append(drawn)
    return False, card, penalty, sticker_index


# ==================== PHASE 3: DECIDE ====================
def player_decides(game_state, discard_index: int = None):
    current_player = game_state.current_player()
    drawn_card = game_state.drawn_card

    if drawn_card is None:
        raise ValueError("No drawn card to decide on")

    if discard_index is None:
        raise ValueError("discard_index is required")

    hand_len = len(current_player.hand)

    # discard_index == hand_len means reject the drawn card back to the discard pile.
    if discard_index == hand_len:
        discard_card = drawn_card
        game_state.discard_pile.append(discard_card)
    elif 0 <= discard_index < hand_len:
        discard_card = current_player.hand[discard_index]
        current_player.hand[discard_index] = drawn_card
        game_state.discard_pile.append(discard_card)
    else:
        raise ValueError("Invalid discard_index")

    # Jack and Queen powers trigger whenever that card hits the discard pile,
    # including when rejecting the drawn card back to discard.
    if discard_card.rank in ("J", "Q"):
        game_state.pending_action_card = discard_card.rank
        game_state.phase = "action"
    else:
        game_state.clear_pending_action()
        game_state.phase = "next_turn"

    game_state.drawn_card = None

    return game_state.pending_action_card, discard_card
def get_action_option(game_state):
    """Return whether an action is available after discard."""
    action_type = game_state.pending_action_card
    return {
        "actionAvailable": action_type is not None,
        "actionType": action_type,
        "topDiscard": game_state.top_discard().rank if game_state.top_discard() else None,
    }


def perform_action(game_state, action_type, player_action):
    """Execute the chosen action card ability."""
    if game_state.phase != "action":
        raise ValueError("No special action is available right now")
    if game_state.pending_action_card != action_type:
        raise ValueError(
            f"Expected {game_state.pending_action_card} action, not {action_type}"
        )

    if action_type == 'J':
        result = handle_action_j_swap(game_state, *player_action)
    elif action_type == 'Q':
        result = handle_action_q_peek(game_state, *player_action)
    else:
        return False

    if result:
        game_state.clear_pending_action()
        # Let the player stick or finish up before passing play on.
        game_state.phase = "next_turn"
    return result


def skip_action(game_state):
    """Skip the available action and advance to the next turn."""
    if game_state.pending_action_card:
        print(f"Player {game_state.current_player().name} skipped the {game_state.pending_action_card} action.")
        game_state.clear_pending_action()
    end_current_turn(game_state)
    return True


# ==================== PHASE 4: NEXT TURN ====================
def end_current_turn(game_state):
    """Move to the next player's turn."""
    game_state.current_player_index = (game_state.current_player_index + 1) % len(game_state.players)

    if game_state.cambio_called_by is not None and game_state.current_player_index == game_state.cambio_called_by:
        print("Cambio round complete — revealing hands and scoring.")
        end_round_and_score(game_state)
        game_state.phase = 'game_over'
        return

    game_state.phase = 'draw'
    print(f"\n--- {game_state.current_player().name}'s turn ---")


def next_turn(game_state):
    """End the current turn (e.g. after a special action)."""
    end_current_turn(game_state)

# ==================== ACTIONS  ====================

def handle_action_j_swap(game_state, player1_index, card1_index, player2_index, card2_index):
    """Action J: swap any two face-down cards on the table between any players.

    player1_index, player2_index: indices into game_state.players
    card1_index, card2_index: positions in the players' hands 
    Returns True on success, False otherwise.
    """
    players = game_state.players
    if not (0 <= player1_index < len(players)):
        print("Invalid player1 index for action J")
        return False
    if not (0 <= player2_index < len(players)):
        print("Invalid player2 index for action J")
        return False

    p1 = players[player1_index]
    p2 = players[player2_index]

    if not (0 <= card1_index < len(p1.hand)):
        print("Invalid card1 index for action J")
        return False
    if not (0 <= card2_index < len(p2.hand)):
        print("Invalid card2 index for action J")
        return False

    p1.hand[card1_index], p2.hand[card2_index] = p2.hand[card2_index], p1.hand[card1_index]
    print(f"Action J: swapped {p1.name}[{card1_index}] with {p2.name}[{card2_index}]")
    return True


def handle_action_q_peek(game_state, peeker_index, target_player_index, card_index):
    """Action Q: peek at any player's face-down card.

    The peek is hidden; this function returns the Card object to the caller/UI
    and logs that a peek occurred without printing the card contents.
    Returns the Card on success, or None on invalid input.
    """
    players = game_state.players
    if not (0 <= peeker_index < len(players)):
        print("Invalid peeker index for action Q")
        return None
    if not (0 <= target_player_index < len(players)):
        print("Invalid target player index for action Q")
        return None

    target = players[target_player_index]
    if not (0 <= card_index < len(target.hand)):
        print("Invalid card index for action Q")
        return None

    # Don't reveal card details in logs; return to caller who should show only to peeker
    print(f"Action Q: {players[peeker_index].name} peeked at {target.name}'s card [{card_index}] (hidden)")
    return target.hand[card_index]


# ==================== CAMBIO & SCORING ====================
def card_value(card):
    """Return an integer value for scoring purposes.

    Numeric ranks return their integer value. Face ranks map as:
    A=1, J=11, Q=12, K=13. Adjust mapping as desired.
    """
    if card is None:
        return 0
    rank = str(card.rank)
    if rank.isdigit():
        return int(rank)
    # Face card mappings (K depends on suit: red kings=0, black kings=13)
    if rank.upper() == 'A':
        return 1
    if rank.upper() == 'J':
        return 11
    if rank.upper() == 'Q':
        return 12
    if rank.upper() == 'K':
        suit = getattr(card, 'suit', '').lower()
        if suit in ('hearts', 'diamonds'):
            return 0
        if suit in ('spades', 'clubs'):
            return 13
        return 13
    return 0


def call_cambio(game_state, caller_index=None):
    """Invoke cambio from the specified player (defaults to current player).

    When called, the game will continue until play returns to the caller,
    at which point hands are revealed and scoring occurs.
    """
    if caller_index is None:
        caller_index = game_state.current_player_index
    if game_state.cambio_called_by is not None:
        print(f"Cambio already called by {game_state.players[game_state.cambio_called_by].name}")
        return False
    game_state.cambio_called_by = caller_index
    print(f"{game_state.players[caller_index].name} called CAMBIO! One final round will be played.")
    return True


def end_round_and_score(game_state):
    """Reveal all players' hands, compute scores, and set `game_state.winner`.

    Scoring sums `card_value` across each player's hand. The lowest total wins.
    """
    scores = {}
    print("\n--- Revealing hands and scoring ---")
    for p in game_state.players:
        values = [card_value(c) for c in p.hand]
        total = sum(values)
        scores[p.id] = total
        hand_desc = ", ".join([f"{c.rank} of {c.suit}" for c in p.hand])
        print(f"{p.name} hand: {hand_desc} -> total: {total}")

    # Determine winner: lowest score wins
    winner_id = min(scores, key=lambda pid: scores[pid])
    winner = next((p for p in game_state.players if p.id == winner_id), None)
    if winner:
        game_state.winner = winner.id
        print(f"\nWinner: {winner.name} with {scores[winner.id]} points!")
    else:
        print("\nNo winner determined.")

    return game_state.winner

# ==================== MAIN GAME LOOP ====================
def play_turn(game_state):
    """Execute one complete turn cycle"""
    draw_card(game_state)
    # Player decision would come from UI input
    # player_decides(game_state, keep_card=True/False, discard_index=...)
    # check_cambio(game_state)
    # next_turn(game_state)