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
    
    game_state.phase = 'player_turn'
    return game_state

# ==================== PHASE 2: DRAW ====================
def draw_card(game_state):
    """Current player draws a card from the deck"""
    current_player = game_state.current_player()
    drawn_card = game_state.deck.draw()
    
    if drawn_card:
        game_state.drawn_card = drawn_card
        print(f"[{current_player.name}] drew: {drawn_card.rank} of {drawn_card.suit}")
        game_state.phase = 'decide'
        return drawn_card
    else:
        print("Deck is empty! Game over.")
        return None


# ==================== PHASE 3: DECIDE ====================
def player_decides(game_state, keep_card: bool, discard_index: int = None):
    """Current player decides to keep or reject the drawn card"""
    current_player = game_state.current_player()
    drawn_card = game_state.drawn_card
    discard_card = None
    
    if keep_card:
        current_player.hand.append(drawn_card)
        if discard_index is not None and 0 <= discard_index < len(current_player.hand) - 1:
            discard_card = current_player.hand.pop(discard_index)
            game_state.discard_pile.append(discard_card)
            print(f"[{current_player.name}] kept {drawn_card.rank} of {drawn_card.suit}, discarded {discard_card.rank} of {discard_card.suit}")
    else:
        discard_card = drawn_card
        game_state.discard_pile.append(drawn_card)
        print(f"[{current_player.name}] rejected {drawn_card.rank} of {drawn_card.suit}")

    if discard_card.rank in ('J', 'Q'):
        print(f"Top discard is now {discard_card.rank} of {discard_card.suit}, action available!")
        game_state.pending_action_card = discard_card.rank
    else:
        game_state.clear_pending_action()
    
    game_state.drawn_card = None
    return game_state.pending_action, discard_card


def action_card_available(game_state, player_action=None, discard_card=None):
    action_type = game_state.check_action()
    if not action_type:
        return None
    print(f"Player {game_state.current_player().name} has an action card available: {action_type}")

    if discard_card is None:
        discard_card = game_state.top_discard()

    if player_action is None:
        return action_type

    if action_type == 'J':
        print("Action J: swap any two face-down cards on the table between any players.")
        result = handle_action_j_swap(game_state, *player_action)
    elif action_type == 'Q':
        print("Action Q: peek at any player's face-down card.")
        result = handle_action_q_peek(game_state, *player_action)
    else:
        result = None

    if result:
        game_state.clear_pending_action()
    return result


def skip_action(game_state):
    """The player chose not to use the available action and ends their decision phase."""
    action_type = game_state.check_action()
    if action_type:
        print(f"Player {game_state.current_player().name} skipped the {action_type} action.")
        game_state.clear_pending_action()
    return True


# ==================== PHASE 4: NEXT TURN ====================
def next_turn(game_state):
    """Move to the next player's turn"""
    game_state.current_player_index = (game_state.current_player_index + 1) % len(game_state.players)
    game_state.phase = 'draw'
    print(f"\n--- {game_state.current_player().name}'s turn ---")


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

    print(f"Action Q: {players[peeker_index].name} peeked at {target.name}'s card [{card_index}] (hidden)")
    return target.hand[card_index]


# ==================== MAIN GAME LOOP ====================
def play_turn(game_state):
    """Execute one complete turn cycle"""
    draw_card(game_state)
    # Player decision would come from UI input
    # player_decides(game_state, keep_card=True/False, discard_index=...)
    # action_available = action_card_available(game_state)
    # if action_available:
    #     if use_action:
    #         action_card_available(game_state, player_action)
    #     else:
    #         skip_action(game_state)
    # next_turn(game_state)


if __name__ == '__main__':
    players = [Player(1, 'Alice'), Player(2, 'Bob')]
    state = setup_game(players)
    print('Initial hands:')
    for p in state.players:
        print(p.name, [(c.rank, c.suit) for c in p.hand])
    print('Top discard:', state.top_discard())
