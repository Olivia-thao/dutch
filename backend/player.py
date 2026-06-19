class Player:
    def __init__(self, id, name):
        self.id = id
        self.name = name
        self.hand = []
        self.called_cambio = False
        self.initial_peeks = []

