'use strict';

function drawKnown() {
    const known = byId('known-players');
    known.innerHTML = '';
    const names = Object.values(getAllPlayers()).map(p => p && p.name).filter(n => typeof n === 'string');
    if (!names.length) return;

    const title = document.createElement('div');
    title.className = 'known-title';
    title.textContent = 'Или выберите участника из списка:';
    known.appendChild(title);
    names.forEach(n => {
        const row = document.createElement('div');
        row.className = 'known-row';
        const pick = document.createElement('button');
        pick.textContent = n;
        pick.title = 'Играть под этим именем';
        if (currentPlayer && normName(n) === normName(currentPlayer)) pick.classList.add('primary');
        pick.onclick = () => pickPlayer(n);
        const del = document.createElement('button');
        del.textContent = '×';
        del.title = 'Удалить игрока и его результаты';
        del.onclick = () => removePlayer(n);
        row.append(pick, del);
        known.appendChild(row);
    });
}

function pickPlayer(name) {
    choosePlayer(name);
    location.href = '../index.html';
}

function removePlayer(name) {
    if (!confirm(`Удалить игрока «${name}» и все его результаты?`)) return;
    const players = getAllPlayers();
    delete players[normName(name)];
    updatePlayersList(players);
    if (currentPlayer && normName(currentPlayer) === normName(name)) {
        saveStorageData(APP_ID + '.currentUser', null);
        currentPlayer = '';
        refreshNav();
    }
    drawKnown();
}

function submitPlayer() {
    const name = byId('player-name').value.trim().replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{N} _.\-]{2,20}$/u.test(name)) {
        byId('reg-error').textContent = 'Имя: от 2 до 20 символов (буквы, цифры, пробел, дефис, точка)';
        return;
    }
    const existing = Object.values(getAllPlayers()).find(p => p && typeof p.name === 'string' && normName(p.name) === normName(name));
    pickPlayer(existing ? existing.name : name);
}

function startPlayerPage() {
    byId('btn-save-player').addEventListener('click', submitPlayer);
    byId('player-name').addEventListener('keydown', e => { if (e.key === 'Enter') submitPlayer(); });
    drawKnown();
    byId('player-name').focus();
}

startPlayerPage();
