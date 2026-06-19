from flask import Flask, request, jsonify, send_from_directory
from game import (
    setup_game,
    draw_card,
    take_discard_card,
    stick_card,
    player_decides,
    perform_action,
    skip_action,
    next_turn,
    call_cambio,
    peek_initial_card,
    finish_initial_peek,
    INITIAL_PEEKS_REQUIRED,
)
from player import Player
from rooms import RoomManager
import os

app = Flask(__name__)
room_manager = RoomManager()
local_game_state = None
FRONTEND_DIST = os.environ.get("FRONTEND_DIST")


class GameSession:
    def __init__(self, state, room=None, player_id=None, table_view=False):
        self.state = state
        self.room = room
        self.player_id = player_id
        self.table_view = table_view

    @property
    def is_local(self):
        return self.room is None


def serialize_card(card):
    if card is None:
        return None
    return {"suit": card.suit, "rank": card.rank}


def serialize_player(player, reveal_hand=False, is_you=False):
    return {
        "id": player.id,
        "name": player.name,
        "hand": [serialize_card(card) if reveal_hand else None for card in player.hand],
        "calledCambio": player.called_cambio,
        "initialPeeks": list(player.initial_peeks),
        "isYou": is_you,
    }


def serialize_state(state, room=None, viewer_player_id=None, table_view=False):
    reveal = state.phase == "game_over"
    current = state.current_player()
    viewer_is_current = viewer_player_id == current.id if viewer_player_id else table_view
    show_drawn = table_view or viewer_is_current

    players_data = []
    for player in state.players:
        is_you = viewer_player_id == player.id if viewer_player_id else False
        reveal_hand = reveal or table_view
        players_data.append(serialize_player(player, reveal_hand=reveal_hand, is_you=is_you))

    return {
        "roomCode": room.code if room else None,
        "mode": room.mode if room else "local",
        "viewerPlayerId": viewer_player_id,
        "tableView": table_view,
        "currentPlayerId": current.id,
        "currentPlayerName": current.name,
        "phase": state.phase,
        "deckSize": len(state.deck.cards),
        "discardTop": serialize_card(state.top_discard()),
        "pendingAction": state.pending_action_card,
        "cambioCalledBy": state.cambio_called_by,
        "winner": state.winner,
        "drawnCard": serialize_card(state.drawn_card) if show_drawn else None,
        "initialPeeksRequired": INITIAL_PEEKS_REQUIRED,
        "currentInitialPeeks": len(current.initial_peeks),
        "players": players_data,
    }


def serialize_lobby(room):
    return {
        "roomCode": room.code,
        "mode": room.mode,
        "hostPlayerId": room.host_player_id,
        "status": "playing" if room.game_state else "lobby",
        "players": [
            {"id": player.id, "name": player.name, "isHost": player.id == room.host_player_id}
            for player in room.players
        ],
    }


def resolve_online_auth():
    token = request.headers.get("X-Player-Token")
    if not token:
        return None, None, (jsonify({"error": "X-Player-Token header required"}), 401)

    room = room_manager.get_room_by_token(token)
    if room is None:
        return None, None, (jsonify({"error": "Invalid player token"}), 401)

    player_id = room.tokens.get(token)
    table_view = player_id == "__table__"
    return room, player_id if not table_view else None, None


def resolve_session():
    """Resolve an active game for pass-and-play (local) or online play."""
    global local_game_state
    token = request.headers.get("X-Player-Token")

    if token:
        room = room_manager.get_room_by_token(token)
        if room is not None:
            if room.game_state is None:
                return None, (jsonify({"error": "Game not started"}), 400)
            player_id = room.tokens.get(token)
            table_view = player_id == "__table__"
            return GameSession(
                room.game_state,
                room=room,
                player_id=None if table_view else player_id,
                table_view=table_view or room.mode == "local",
            ), None

    if local_game_state is not None:
        return GameSession(local_game_state, table_view=True), None

    if token:
        return None, (
            jsonify({"error": "Session expired. Please start a new game."}),
            401,
        )
    return None, (jsonify({"error": "No active game"}), 400)


def require_current_turn(session):
    if session.table_view or session.is_local:
        return None
    current_id = session.state.current_player().id
    if session.player_id != current_id:
        return (jsonify({"error": "Not your turn"}), 403)
    return None


def state_response(session, **extra):
    payload = {
        "state": serialize_state(
            session.state,
            room=session.room,
            viewer_player_id=session.player_id,
            table_view=session.table_view,
        )
    }
    payload.update(extra)
    return jsonify(payload)


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-Player-Token"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response


@app.route("/api/rooms", methods=["POST"])
def api_create_room():
    data = request.get_json() or {}
    host_name = (data.get("hostName") or "Host").strip() or "Host"

    room = room_manager.create_room(mode="online")
    host = room.add_player(host_name)

    return jsonify({
        "roomCode": room.code,
        "playerToken": host.token,
        "playerId": host.id,
        "lobby": serialize_lobby(room),
    })


@app.route("/api/rooms/<code>/join", methods=["POST"])
def api_join_room(code):
    room = room_manager.get_room(code)
    if room is None:
        return jsonify({"error": "Room not found"}), 404
    if room.game_state is not None:
        return jsonify({"error": "Game already started"}), 400

    data = request.get_json() or {}
    name = (data.get("name") or "Player").strip() or "Player"

    try:
        player = room.add_player(name)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    return jsonify({
        "roomCode": room.code,
        "playerToken": player.token,
        "playerId": player.id,
        "lobby": serialize_lobby(room),
    })


@app.route("/api/rooms/<code>", methods=["GET"])
def api_room_lobby(code):
    room = room_manager.get_room(code)
    if room is None:
        return jsonify({"error": "Room not found"}), 404
    return jsonify(serialize_lobby(room))


@app.route("/api/rooms/<code>/start", methods=["POST"])
def api_start_room(code):
    room, player_id, err = resolve_online_auth()
    if err:
        return err
    if room.code != code:
        return jsonify({"error": "Token does not match room"}), 403
    if player_id != room.host_player_id:
        return jsonify({"error": "Only the host can start the game"}), 403
    if len(room.players) < 2:
        return jsonify({"error": "Need at least 2 players"}), 400
    if room.game_state is not None:
        return jsonify({"error": "Game already started"}), 400

    players = [Player(p.id, p.name) for p in room.players]
    room.game_state = setup_game(players)
    return state_response(GameSession(room.game_state, room=room, player_id=player_id))


@app.route("/api/game/setup", methods=["POST"])
def api_setup_game():
    global local_game_state
    data = request.get_json() or {}
    players_data = data.get("players", [])
    if not players_data:
        return jsonify({"error": "players list required"}), 400

    players = [Player(p["id"], p["name"]) for p in players_data]
    local_game_state = setup_game(players)

    return jsonify({
        "mode": "local",
        **serialize_state(local_game_state, table_view=True),
    })


@app.route("/api/game/state", methods=["GET"])
def api_game_state():
    session, err = resolve_session()
    if err:
        return err
    return jsonify(
        serialize_state(
            session.state,
            room=session.room,
            viewer_player_id=session.player_id,
            table_view=session.table_view,
        )
    )


@app.route("/api/game/initial-peek", methods=["POST"])
def api_initial_peek():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    data = request.get_json() or {}
    card_index = data.get("card_index")
    if card_index is None:
        return jsonify({"error": "card_index is required"}), 400

    try:
        card = peek_initial_card(session.state, card_index)
    except ValueError as err_msg:
        return jsonify({"error": str(err_msg)}), 400

    return state_response(session, peekedCard=serialize_card(card))


@app.route("/api/game/finish-initial-peek", methods=["POST"])
def api_finish_initial_peek():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    try:
        finish_initial_peek(session.state)
    except ValueError as err_msg:
        return jsonify({"error": str(err_msg)}), 400

    return state_response(session)


@app.route("/api/turn/draw", methods=["POST"])
def api_turn_draw():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    try:
        drawn = draw_card(session.state)
    except ValueError as err_msg:
        return jsonify({"error": str(err_msg)}), 400

    return state_response(session, drawnCard=serialize_card(drawn))


@app.route("/api/turn/take-discard", methods=["POST"])
def api_take_discard():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    try:
        drawn = take_discard_card(session.state)
    except ValueError as err_msg:
        return jsonify({"error": str(err_msg)}), 400

    return state_response(session, drawnCard=serialize_card(drawn))


@app.route("/api/turn/stick", methods=["POST"])
def api_stick():
    session, err = resolve_session()
    if err:
        return err

    data = request.get_json() or {}
    card_owner_index = data.get("card_owner_index", data.get("player_index"))
    card_index = data.get("card_index")
    sticker_index = data.get("sticker_index")

    if card_owner_index is None:
        return jsonify({"error": "card_owner_index is required"}), 400
    if card_index is None:
        return jsonify({"error": "card_index is required"}), 400
    if sticker_index is None:
        return jsonify({"error": "sticker_index is required"}), 400

    try:
        success, stick_card_obj, penalty, penalty_player_index = stick_card(
            session.state,
            int(card_owner_index),
            int(card_index),
            int(sticker_index),
        )
    except ValueError as err_msg:
        return jsonify({"error": str(err_msg)}), 400

    return state_response(
        session,
        success=success,
        stickCard=serialize_card(stick_card_obj),
        penaltyCards=[serialize_card(c) for c in penalty],
        penaltyPlayerIndex=penalty_player_index,
    )


@app.route("/api/turn/decide", methods=["POST"])
def api_turn_decide():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    data = request.get_json() or {}
    discard_index = data.get("discard_index")
    if discard_index is None:
        return jsonify({"error": "discard_index is required"}), 400

    try:
        action_type, discard_card = player_decides(session.state, discard_index)
    except ValueError as err_msg:
        return jsonify({"error": str(err_msg)}), 400

    return state_response(
        session,
        actionAvailable=action_type is not None,
        actionType=action_type,
        discardCard=serialize_card(discard_card),
    )


@app.route("/api/turn/action", methods=["POST"])
def api_turn_action():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    data = request.get_json() or {}
    action_type = data.get("action_type")
    player_action = data.get("player_action")
    if action_type is None or player_action is None:
        return jsonify({"error": "action_type and player_action are required"}), 400

    try:
        result = perform_action(session.state, action_type, player_action)
    except ValueError as err_msg:
        return jsonify({"error": str(err_msg)}), 400

    peeked_card = None
    if action_type == "Q" and result is not None and result is not False:
        peeked_card = serialize_card(result)
        success = True
    else:
        success = bool(result)

    extra = {"success": success}
    if peeked_card:
        extra["peekedCard"] = peeked_card
    return state_response(session, **extra)


@app.route("/api/turn/skip-action", methods=["POST"])
def api_turn_skip_action():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    skip_action(session.state)
    return state_response(session)


@app.route("/api/turn/next", methods=["POST"])
def api_turn_next():
    session, err = resolve_session()
    if err:
        return err

    turn_err = require_current_turn(session)
    if turn_err:
        return turn_err

    next_turn(session.state)
    return state_response(session)


@app.route("/api/game/call-cambio", methods=["POST"])
def api_call_cambio():
    session, err = resolve_session()
    if err:
        return err

    data = request.get_json() or {}
    caller_id = data.get("caller_id")

    caller_index = None
    if caller_id is not None:
        for idx, p in enumerate(session.state.players):
            if p.id == caller_id:
                caller_index = idx
                break
        if caller_index is None:
            return jsonify({"error": "caller_id not found among players"}), 400
    elif session.player_id:
        for idx, p in enumerate(session.state.players):
            if p.id == session.player_id:
                caller_index = idx
                break

    success = call_cambio(session.state, caller_index)
    return state_response(session, success=bool(success))


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    if not FRONTEND_DIST or not os.path.isdir(FRONTEND_DIST):
        return jsonify({"message": "Cambio API running. Set FRONTEND_DIST to serve the built frontend."})

    if path.startswith("api/"):
        return jsonify({"error": "Not found"}), 404

    file_path = os.path.join(FRONTEND_DIST, path)
    if path and os.path.isfile(file_path):
        return send_from_directory(FRONTEND_DIST, path)

    return send_from_directory(FRONTEND_DIST, "index.html")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=True)
