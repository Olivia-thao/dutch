class GameState:
    def __init__(self, players, deck):
        self.players = players
        self.deck = deck
        self.discard_pile = []
        self.phase = 'setup' 
        self.current_player_index = 0

        self.pending_action_card = None
        self.drawn_card = None
        self.cambio_called_by = None
        self.winner = None

    def current_player(self):
        return self.players[self.current_player_index]
    
    def top_discard(self):
        return self.discard_pile[-1] if self.discard_pile else None

    def clear_pending_action(self):
        self.pending_action_card = None

    def check_action(self):
        return self.pending_action_card if self.pending_action_card else None