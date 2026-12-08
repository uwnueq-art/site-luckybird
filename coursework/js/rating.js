'use strict';

let ratingSort = 'score';

const formatDate = iso => {
    const t = iso ? Date.parse(iso) : 0;
    return t ? new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
};

function appendTableRow(body, values, cls) {
    const tr = document.createElement('tr');
    if (cls) tr.className = cls;
    values.forEach(v => {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
    });
    body.appendChild(tr);
}

function drawRatingTable() {
    const players = Object.values(getAllPlayers()).filter(p => p && typeof p.name === 'string');
    players.forEach(p => { p.total = calcTotal(p.best); });
    const time = p => (p.last ? Date.parse(p.last) || 0 : 0);
    if (ratingSort === 'name') players.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    else if (ratingSort === 'date') players.sort((a, b) => time(b) - time(a));
    else players.sort((a, b) => b.total - a.total);

    document.querySelectorAll('.sort-btn').forEach(b => b.classList.toggle('active', b.dataset.sort === ratingSort));

    const body = byId('rating-body');
    body.innerHTML = '';
    const me = currentPlayer ? normName(currentPlayer) : '';
    players.forEach((p, i) => {
        const passed = ORDER.filter(k => p.passed && p.passed[k]).length;
        appendTableRow(body, [i + 1, p.name, p.total, `${passed} из ${ORDER.length}`, Number(p.games) || 0, formatDate(p.last)],
               normName(p.name) === me ? 'me' : '');
    });
    byId('rating-empty').style.display = players.length ? 'none' : 'block';

    const bests = byId('best-list');
    bests.innerHTML = '';
    ORDER.forEach(k => {
        let top = null;
        players.forEach(p => {
            const v = Number(p.best && p.best[k]) || 0;
            if (v > 0 && (!top || v > top.v)) top = { v, name: p.name };
        });
        const li = document.createElement('li');
        li.textContent = `${k} ${SUB[k].name}: ` + (top ? `${top.v} (${top.name})` : '—');
        bests.appendChild(li);
    });
}

function resetRating() {
    if (!confirm('Очистить весь рейтинг? Результаты всех игроков будут удалены.')) return;
    try { localStorage.removeItem(APP_ID + '.players'); } catch (e) {}
    if (currentPlayer) choosePlayer(currentPlayer);
    drawRatingTable();
}

function startRating() {
    byId('rating-player').textContent = currentPlayer || 'не выбран';
    document.querySelectorAll('.sort-btn').forEach(b =>
        b.addEventListener('click', () => { ratingSort = b.dataset.sort; drawRatingTable(); }));
    byId('btn-clear-rating').addEventListener('click', resetRating);
    drawRatingTable();
}

startRating();
