from card import Card
import random

class Deck:
    def __init__(self, cards=None):
        # If no card list provided, build a standard deck
        self.cards = cards if cards is not None else Deck.create_standard_deck()

    def shuffle(self):
        random.shuffle(self.cards)

    def draw(self):
        return self.cards.pop() if self.cards else None

    def is_empty(self):
        return len(self.cards) == 0

    def size(self):
        return len(self.cards)
    
    @staticmethod
    def create_standard_deck():
        suits = ['Hearts', 'Diamonds', 'Clubs', 'Spades']
        ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
        return [Card(s, r) for s in suits for r in ranks]
    
