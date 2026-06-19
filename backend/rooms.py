import secrets
import string

from player import Player


def _token():
    return secrets.token_urlsafe(24)


def _room_code():
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(6))


class RoomPlayer:
    def __init__(self, player_id, name, token, index):
        self.id = player_id
        self.name = name
        self.token = token
        self.index = index


class GameRoom:
    def __init__(self, code, mode="online"):
        self.code = code
        self.mode = mode  # "online" | "local"
        self.host_player_id = None
        self.players = []
        self.tokens = {}
        self.table_token = None
        self.game_state = None

    def player_by_id(self, player_id):
        for player in self.players:
            if player.id == player_id:
                return player
        return None

    def player_by_token(self, token):
        player_id = self.tokens.get(token)
        if not player_id:
            return None
        return self.player_by_id(player_id)

    def add_player(self, name, player_id=None):
        if self.game_state is not None:
            raise ValueError("Game already started")
        if len(self.players) >= 6:
            raise ValueError("Room is full")

        index = len(self.players)
        player_id = player_id or f"p{index + 1}"
        token = _token()
        room_player = RoomPlayer(player_id, name, token, index)
        self.players.append(room_player)
        self.tokens[token] = player_id

        if self.host_player_id is None:
            self.host_player_id = player_id

        return room_player

    def set_table_token(self):
        self.table_token = _token()
        self.tokens[self.table_token] = "__table__"
        return self.table_token


class RoomManager:
    def __init__(self):
        self.rooms = {}

    def create_room(self, mode="online"):
        code = _room_code()
        while code in self.rooms:
            code = _room_code()
        room = GameRoom(code, mode=mode)
        self.rooms[code] = room
        return room

    def get_room(self, code):
        return self.rooms.get(code)

    def get_room_by_token(self, token):
        for room in self.rooms.values():
            if token in room.tokens:
                return room
        return None
