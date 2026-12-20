import math
import random
from flask import Flask, render_template, jsonify, request

app = Flask(__name__) #Creates one empty web application

#Data:
rooms = {}
next_room_id = 1 #next room_id of a room someone will make
stats = {} #stats for player
NOTES = ['c/4','d/4']
WHITE_NOTES = NOTES[:7]

@app.route('/login')
def login():
    return render_template('login.html')

@app.route('/signup')
def signup():
    return render_template('signup.html')

@app.route('/')
def main_page():
    # Placeholder until login is wired up - swap in the logged-in user's name.
    username = 'Username'
    return render_template('main.html', username=username) #when user come to this page, the server sends main.html to the user

@app.route('/home')
def home():
    return render_template('home.html')

@app.route('/settings')
def settings():
    return render_template('settings.html')

@app.route('/waiting')
def waiting():
    # Placeholder until login is wired up - swap in the logged-in user's name.
    username = 'Username'
    return render_template('waiting_room.html', username=username)

@app.route('/game_room')
def game_room():
    # Placeholders until rooms are stored server-side - fill from the room record.
    room = {
        'title': 'Game room',
        'genre': '\u2014',
        'sig': '4/4',
        'prompt': 'Compose a short melody for your team\'s theme.',
        'minutes': 5,
    }
    username = 'Username'
    return render_template('game_room.html', room=room, username=username)

@app.route('/stage')
def stage():
    return render_template('stage.html')

@app.route('/profile')
def profile():
    # Placeholders only - no sample data. Fill these from the account record.
    record = {'wins': 0, 'draws': 0, 'losses': 0}
    total = sum(record.values())

    player = {
        'display_name': 'Username',
        'handle': 'username',
        'joined': '\u2014',
        'title': '\u2014',
        'favourite': '\u2014',
        'streak': 0,
        'best_streak': 0,
    }

    # Donut geometry: stroke-dash segments on a circle of radius R.
    R, GAP_DEG = 54, 3
    circ = 2 * math.pi * R
    gap = circ * GAP_DEG / 360

    colours = {'wins': '#ad9418', 'draws': '#3576e4', 'losses': '#d9403a'}
    donut, offset = [], 0.0
    for key in ('wins', 'draws', 'losses'):
        value = record[key]
        share = value / total if total else 0
        length = max(circ * share - gap, 0)
        donut.append({
            'label': key.capitalize(),
            'value': value,
            'pct': round(share * 100, 1),
            'colour': colours[key],
            'dash': f'{length:.2f} {circ - length:.2f}',
            'offset': f'{-offset:.2f}',
        })
        offset += circ * share

    # Stacked bars: results per month. Labels stay so the axis still reads.
    months = [{'month': m, 'wins': 0, 'draws': 0, 'losses': 0}
              for m in ('Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep')]
    tallest = max((m['wins'] + m['draws'] + m['losses'] for m in months),
                  default=0) or 1
    for m in months:
        played = m['wins'] + m['draws'] + m['losses']
        m['played'] = played
        m['scale'] = round(played / tallest * 100, 1)
        for key in ('wins', 'draws', 'losses'):
            m[key + '_h'] = round(m[key] / played * 100, 1) if played else 0

    return render_template(
        'profile.html',
        player=player,
        record=record,
        total=total,
        win_rate=round(record['wins'] / total * 100, 1) if total else 0,
        donut=donut,
        circ=round(circ, 2),
        months=months,
        recent=[],
        matches=[],
    )

@app.route('/api/rooms')
def list_rooms(): #sending the list of rooms to the client
    return jsonify((list(rooms.values())))

@app.route('/api/rooms/<int:room_id>')
def get_room(room_id):
    room = rooms.get(room_id)

    if room is None: #if the room is running
        return jsonify({'error':'No such room'})

    return jsonify(room) #only runs if if statement doesnt run, because return statements go throguh if statements
#and to teh functions

#methods: GET: sending fro server to user
#POST: when user request for the server to process something from the user

@app.route('/api/rooms', methods=['POST'])
def create_room():
    global next_room_id
    data = request.get_json() or {} #for creating room

    host = data.get('host', '').strip()
    if not host:
        return jsonify({'error': 'Host name is required'}), 400 #temporary error code, idk what to do

    player_mode = data.get('player_mode', '').strip()
    if  player_mode not in ('1v1', '2v2', '4v4', '8v8', 't1_2v', 't1_4v', 't1_8v'):
        return jsonify({'error': 'Player mode is required'}), 400

    room = {
        'id': next_room_id,
        'title': data.get('title', 'New Room'),
        'genre': data.get('genre', 'None'),
        'description': data.get('description', ''),
        'art_theme': data.get('art_theme', 'classic'),
        'round_duration': data.get('round_duration', 300),
        'host': host,
        'player_mode': player_mode,
        'players': [{'name': host, 'team':'blue'}],
        'status': 'open'
    }

    rooms[next_room_id] = room #adding new room to the list of rooms
    next_room_id += 1
    return jsonify(room)

if __name__ == '__main__':
    app.run(debug=True, port=5001) #run the web app
