// Lobby + waiting room for /waiting.
// Everything here is example data: no real rooms, no server. Other players
// "join" and "ready up" on timers so the flow can be seen working.

const ME = document.body.dataset.username || 'You';
const GAME_URL = document.body.dataset.gameUrl || '/game_room';

const NAMES = [
    'mila_keys', 'bassline_ben', 'theo.strings', 'nova_drums', 'ivy_sax',
    'oscar_cello', 'juno_beats', 'rafa_trumpet', 'lena_violin', 'kai_synth',
    'ada_flute', 'max_ukulele', 'zoe_harp', 'finn_guitar', 'remy_organ',
];

// [title, genre (10 characters max), host, time signature, players in, max players, status, description]
const ROOMS = [
    ['Late night jazz jam',       'Jazz',       'mila_keys',    '4/4',        3, 4, 'open',
        'Smoky club, last set of the night. Swing feel, walking bass, and plenty of room for solos.'],
    ['Sunday waltz club',         'Romantic',   'oscar_cello',  '3/4',        2, 6, 'open',
        'Slow and elegant. Think ballroom, chandeliers and a string section. Gentle pace, no rush.'],
    ['Anything goes',             'Mixed',      'kai_synth',    'Free style', 5, 8, 'open',
        'No theme, no rules. Pick whatever you like each round and see what the other team makes of it.'],
    ['Boss battle soundtrack',    'Soundtrack', 'nova_drums',   '4/4',        4, 4, 'full',
        'Final boss, final phase. Big drums, fast tempo, maximum drama.'],
    ['Rainy day lo-fi',           'Lo-fi',      'juno_beats',   '4/4',        1, 2, 'open',
        'Chill one-on-one. Soft keys, vinyl crackle and rain on the window.'],
    ['Ballroom showdown',         'Romantic',   'lena_violin',  '3/4',        6, 6, 'playing',
        'Three against three in the grand ballroom. Waltzes only, and the audience is picky.'],
    ['Pirate shanty crew',        'Folk',       'rafa_trumpet', 'Free style', 2, 4, 'open',
        'Heave ho! Sea shanties, stomping feet and accordions on a creaky ship.'],
    ['Horror movie chase scene',  'Soundtrack', 'remy_organ',   'Free style', 7, 8, 'playing',
        'Something is following you down the hallway. Make it tense, make it creepy.'],
    ['Beginners welcome',         'Classical',  'ada_flute',    '4/4',        2, 8, 'open',
        'New to composing? Come along. Simple themes, friendly crowd, no pressure.'],
    ['Minuet masters',            'Baroque',    'theo.strings', '3/4',        3, 4, 'open',
        'Baroque court dances in the style of Bach. Harpsichords encouraged.'],

    // classical genres
    ['Baroque fugue workshop',    'Baroque',    'remy_organ',   '4/4',        2, 4, 'open',
        'One theme, many voices. Write a subject and let the other parts chase it, the way Bach did.'],
    ['Viennese sonata hall',      'Classical',  'lena_violin',  '4/4',        4, 6, 'open',
        'Classical-era elegance in the style of Mozart and Haydn. Clear melodies, balanced phrases.'],
    ['Romantic nocturnes',        'Romantic',   'mila_keys',    '3/4',        1, 2, 'open',
        'Moonlit piano in the style of Chopin. Expressive, dreamy and a little bit dramatic.'],
    ['Grand opera overture',      'Opera',      'rafa_trumpet', '4/4',        8, 8, 'playing',
        'Curtain up! Big orchestral openings, brass fanfares and a full house watching.'],
    ['Impressionist daydreams',   'Impression', 'zoe_harp',     'Free style', 3, 4, 'open',
        'Hazy colours in the style of Debussy and Ravel. Harps, flutes and shimmering chords.'],
];

// ---------- helpers ----------

function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
}

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// timers belong to the room you're in; leaving clears them all
let timers = [];
function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

// ---------- lobby list ----------

let rooms = ROOMS.map(([title, genre, host, sig, count, max, status, desc]) =>
    ({ title, genre, host, sig, count, max, status, desc, members: [] }));
let filter = 'all';
let selected = null;

// give each example room a made-up set of people that matches its count
function syncMembers(r) {
    if (!r.members.length) r.members.push({ name: r.host, ready: true, host: true });
    while (r.members.length > r.count) r.members.pop();
    while (r.members.length < r.count) {
        const used = new Set(r.members.map(p => p.name));
        r.members.push({ name: pick(NAMES.filter(n => !used.has(n))), ready: Math.random() < .5 });
    }
}
rooms.forEach(syncMembers);

function renderList() {
    const q = $('search').value.trim().toLowerCase();
    const shown = rooms.filter(r =>
        (filter === 'all' || r.sig === filter) &&
        (!q || r.title.toLowerCase().includes(q) || r.genre.toLowerCase().includes(q) || r.host.includes(q)));

    const list = $('room-list');
    list.innerHTML = '';
    shown.forEach(r => list.appendChild(roomRow(r)));

    $('empty').classList.toggle('hidden', shown.length > 0);
    $('room-count').textContent = shown.length;
    renderDetail();
}

function roomRow(r) {
    const li = h('li', 'room row');
    const locked = r.status !== 'open';
    if (r === selected) li.classList.add('is-selected');

    const main = h('div', 'room-main');
    const by = h('div', 'room-by');
    by.append(h('span', 'genre', r.genre), document.createTextNode('hosted by ' + r.host));
    main.append(h('div', 'room-name', r.title), by);

    const meta = h('div', 'room-meta');
    const sig = h('span', 'sig', r.sig);

    const players = h('div', 'players');
    const pips = h('span', 'pips');
    for (let i = 0; i < r.max; i++) {
        // fill alternately blue / red so the pips hint at the two teams
        const p = h('span', 'pip');
        if (i < r.count) p.classList.add(i % 2 ? 'on-red' : 'on-blue');
        pips.appendChild(p);
    }
    players.append(pips, h('span', '', `${r.count}/${r.max}`));

    const label = { open: 'Open', full: 'Full', playing: 'In game' }[r.status];
    const state = h('span', 'state state-' + r.status, label);
    meta.append(sig, players, state);

    const join = h('button', 'btn btn-white btn-sm', locked ? label : 'Join');
    join.type = 'button';
    join.disabled = locked;

    // the button joins straight away; clicking anywhere else on the row
    // opens the details tab on the right
    join.addEventListener('click', e => { e.stopPropagation(); if (!locked) joinRoom(r); });
    li.addEventListener('click', () => select(r));

    li.append(main, meta, join);
    return li;
}

document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('is-on'));
        chip.classList.add('is-on');
        filter = chip.dataset.filter;
        renderList();
    });
});

$('search').addEventListener('input', renderList);

// ---------- details tab ----------

function select(r) {
    selected = r;
    renderList();
    // on narrow screens the tab sits under the list, so bring it into view
    if (window.matchMedia('(max-width: 960px)').matches) {
        $('detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function renderDetail() {
    const r = selected;
    $('detail-empty').classList.toggle('hidden', !!r);
    $('detail-body').classList.toggle('hidden', !r);
    if (!r) return;

    const label = { open: 'Open', full: 'Full', playing: 'In game' }[r.status];
    $('d-title').textContent = r.title;
    $('d-host').textContent = 'hosted by ' + r.host;
    $('d-state').textContent = label;
    $('d-state').className = 'state state-' + r.status;
    $('d-desc').textContent = r.desc;
    $('d-genre').textContent = r.genre;
    $('d-sig').textContent = r.sig;
    $('d-teams').textContent = `${r.max / 2} vs ${r.max / 2}`;
    $('d-count').textContent = `${r.count} / ${r.max}`;

    const per = r.max / 2;
    [['d-blue', 0], ['d-red', 1]].forEach(([id, side]) => {
        const ul = $(id);
        ul.innerHTML = '';
        const team = r.members.filter((_, i) => i % 2 === side);
        for (let i = 0; i < per; i++) {
            const p = team[i];
            ul.appendChild(p
                ? h('li', '', p.name + (p.host ? ' (host)' : ''))
                : h('li', 'is-open', 'open slot'));
        }
    });

    const join = $('d-join');
    join.disabled = r.status !== 'open';
    join.textContent = r.status === 'open' ? 'Join room →' : (r.status === 'full' ? 'Room is full' : 'Game in progress');
}

$('d-join').addEventListener('click', () => {
    if (selected && selected.status === 'open') joinRoom(selected);
});

// "refresh" just nudges the example numbers so the list feels alive
$('refresh').addEventListener('click', () => {
    rooms.forEach(r => {
        if (r.status === 'playing') return;
        r.count = Math.max(1, Math.min(r.max, r.count + Math.round(rand(-1, 1))));
        r.status = r.count >= r.max ? 'full' : 'open';
        syncMembers(r);
    });
    renderList();
});

// ---------- create-room pop-up ----------

const dialog = $('create-dialog');

$('open-create').addEventListener('click', () => {
    $('create-form').reset();
    $('genre-count').textContent = '0/10';
    Object.assign(ts, { top: 4, bottom: 4, free: false });
    renderSig();
    dialog.showModal();
    $('room-name').focus();
});

$('cancel-create').addEventListener('click', () => dialog.close());

// click on the dark backdrop closes it too
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

// ----- time signature picker -----
// top = beats in a bar (1-16), bottom = the note that gets one beat
const BOTTOMS = [2, 4, 8, 16];
const NOTE_NAMES = { 2: 'half note', 4: 'quarter note', 8: 'eighth note', 16: 'sixteenth note' };
const ts = { top: 4, bottom: 4, free: false };

function renderSig() {
    $('ts-top').textContent = ts.top;
    $('ts-bottom').textContent = ts.bottom;
    $('timesig').classList.toggle('is-off', ts.free);
    document.querySelectorAll('.ts-step').forEach(b => {
        const up = b.dataset.dir === '1';
        b.disabled = ts.free || (b.dataset.part === 'top'
            ? (up ? ts.top >= 16 : ts.top <= 1)
            : (up ? ts.bottom >= 16 : ts.bottom <= 2));
    });
    $('sig-value').value = ts.free ? 'Free style' : `${ts.top}/${ts.bottom}`;
    $('sig-hint').textContent = ts.free
        ? 'No fixed time signature. Play it however you like.'
        : `${ts.top} beat${ts.top > 1 ? 's' : ''} in a bar, each one a ${NOTE_NAMES[ts.bottom]}.`;
}

document.querySelectorAll('.ts-step').forEach(b => {
    b.addEventListener('click', () => {
        const dir = Number(b.dataset.dir);
        if (b.dataset.part === 'top') {
            ts.top = Math.min(16, Math.max(1, ts.top + dir));
        } else {
            const i = BOTTOMS.indexOf(ts.bottom) + dir;
            ts.bottom = BOTTOMS[Math.min(BOTTOMS.length - 1, Math.max(0, i))];
        }
        const num = $(b.dataset.part === 'top' ? 'ts-top' : 'ts-bottom');
        num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump');
        renderSig();
    });
});

$('room-genre-input').addEventListener('input', e => {
    $('genre-count').textContent = `${e.target.value.length}/10`;
});

$('free-style').addEventListener('change', e => { ts.free = e.target.checked; renderSig(); });

$('create-form').addEventListener('submit', e => {
    e.preventDefault();
    const form = new FormData(e.target);
    const title = $('room-name').value.trim();
    if (!title) { $('room-name').focus(); return; }
    if (!$('room-genre-input').value.trim()) { $('room-genre-input').focus(); return; }
    dialog.close();
    openRoom({
        title,
        genre: $('room-genre-input').value.trim(),
        desc: $('room-desc-input').value.trim(),
        host: ME,
        sig: form.get('sig'),
        max: Number(form.get('size')),
        players: [{ name: ME, ready: true, me: true, team: 'blue' }],
        owner: true,
    });
});

// ---------- waiting room ----------

let room = null;

const teamOf = team => room.players.filter(p => p.team === team);
const smallerTeam = () => teamOf('red').length < teamOf('blue').length ? 'red' : 'blue';

// Put a player into the room. This is the hook for real players later on:
// when someone joins your room for real (e.g. from a server or socket
// message), call addPlayer({ name, ready: false }) and the room updates.
function addPlayer(player, team) {
    const per = room.max / 2;
    team = team || smallerTeam();
    if (teamOf(team).length >= per) return false;
    room.players.push({ ...player, team, fresh: true });
    renderRoom();
    return true;
}

function removePlayer(player) {
    room.players = room.players.filter(p => p !== player);
    renderRoom();
}

// a stand-in so you can fill your own room and try the game on your own
let blankCount = 0;
function addBlank(team) {
    blankCount += 1;
    return addPlayer({ name: 'Blank player ' + blankCount, ready: true, blank: true }, team);
}

// joining one of the example rooms: the host and others are already inside
function joinRoom(r) {
    // same team split as the details tab: 1st blue, 2nd red, 3rd blue...
    const players = r.members.map((p, i) => ({ ...p, team: i % 2 ? 'red' : 'blue' }));
    const reds = players.filter(p => p.team === 'red').length;
    players.push({ name: ME, ready: false, me: true, fresh: true,
                   team: reds < players.length - reds ? 'red' : 'blue' });
    openRoom({ title: r.title, genre: r.genre, desc: r.desc, host: r.host, sig: r.sig, max: r.max, players, owner: false });

    // the ones who aren't ready yet get there in a few seconds
    room.players.forEach(p => {
        if (!p.ready && !p.me) later(() => { p.ready = true; renderRoom(); }, rand(1500, 7000));
    });
}

function openRoom(data) {
    clearTimers();
    room = data;
    $('lobby-view').classList.add('hidden');
    $('room-view').classList.remove('hidden');
    window.scrollTo(0, 0);

    $('room-title').textContent = room.title;
    $('room-genre').textContent = room.genre;
    $('room-sig').textContent = room.sig;
    $('room-size').textContent = `${room.max / 2} vs ${room.max / 2}`;
    $('room-host').textContent = room.owner ? 'You are the host' : 'Host: ' + room.host;
    $('room-desc').textContent = room.desc || '';
    $('room-desc').classList.toggle('hidden', !room.desc);
    $('start-btn').classList.toggle('hidden', !room.owner);
    $('fill-btn').classList.toggle('hidden', !room.owner);
    $('ready-btn').classList.toggle('hidden', room.owner);
    blankCount = 0;

    renderRoom();
}

function renderRoom() {
    const per = room.max / 2;
    fillTeam($('team-blue'), teamOf('blue'), per, 'blue');
    fillTeam($('team-red'), teamOf('red'), per, 'red');
    $('fill-btn').disabled = room.players.length >= room.max;

    const others = room.players.filter(p => !p.me);
    const me = room.players.find(p => p.me);
    const allReady = others.every(p => p.ready || p.host);
    const status = $('room-status');

    if (room.owner) {
        const canStart = room.players.length >= 2 && allReady;
        $('start-btn').disabled = !canStart;
        status.textContent =
            room.players.length < 2 ? 'Add blank players to fill your room, or wait for others to join.' :
            !allReady ? 'Waiting for everyone to press Ready…' :
            'Everyone is ready. Start when you like!';
    } else {
        const btn = $('ready-btn');
        btn.textContent = me.ready ? '✓ Ready' : 'Ready';
        btn.classList.toggle('is-ready', me.ready);
        status.textContent =
            !me.ready ? 'Press Ready when you are set.' :
            !allReady ? 'Waiting for the others to get ready…' :
            `Everyone is ready. Waiting for ${room.host} to start.`;
    }
}

function fillTeam(ul, players, per, team) {
    ul.innerHTML = '';
    for (let i = 0; i < per; i++) {
        const p = players[i];
        const li = h('li', 'slot');
        const who = h('div', 'who');

        if (!p) {
            li.classList.add('is-empty');
            li.append(h('span', 'avatar'), who);
            if (room.owner) {
                const add = h('button', 'add-slot', '+ Add blank player');
                add.type = 'button';
                add.addEventListener('click', () => addBlank(team));
                who.appendChild(add);
            } else {
                who.appendChild(h('div', 'who-name', 'Open slot'));
            }
            ul.appendChild(li);
            continue;
        }

        if (p.fresh) { li.classList.add('just-joined'); p.fresh = false; }

        const name = h('div', 'who-name', p.name);
        const isHost = p.host || (p.me && room.owner);
        if (isHost) name.appendChild(h('span', 'tag tag-host', 'HOST'));
        if (p.me) name.appendChild(h('span', 'tag tag-you', 'YOU'));
        if (p.blank) { li.classList.add('is-blank'); name.appendChild(h('span', 'tag tag-blank', 'BLANK')); }
        who.appendChild(name);

        const state = isHost
            ? h('span', 'ready-state is-ready', '')
            : h('span', 'ready-state' + (p.ready ? ' is-ready' : ''), p.ready ? '✓ Ready' : 'Not ready');

        li.append(h('span', 'avatar', p.blank ? '?' : p.name[0].toUpperCase()), who, state);

        // the host can take out anyone they added, or anyone else in the room
        if (room.owner && !p.me) {
            const x = h('button', 'remove', '×');
            x.type = 'button';
            x.title = 'Remove ' + p.name;
            x.setAttribute('aria-label', 'Remove ' + p.name);
            x.addEventListener('click', () => removePlayer(p));
            li.appendChild(x);
        }
        ul.appendChild(li);
    }
}

$('ready-btn').addEventListener('click', () => {
    const me = room.players.find(p => p.me);
    me.ready = !me.ready;
    renderRoom();
});

$('fill-btn').addEventListener('click', () => {
    while (room.players.length < room.max && addBlank()) { /* keep filling */ }
});

$('start-btn').addEventListener('click', () => { window.location.href = GAME_URL; });

$('leave').addEventListener('click', () => {
    clearTimers();
    room = null;
    $('room-view').classList.add('hidden');
    $('lobby-view').classList.remove('hidden');
    renderList();
});

renderList();
