'use strict';

function getStorageData(key, fallback) {
    try {
        const v = JSON.parse(localStorage.getItem(key));
        return v === null ? fallback : v;
    } catch (e) { return fallback; }
}

function saveStorageData(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

function getAllPlayers() {
    const d = getStorageData(APP_ID + '.players', {});
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
}

function updatePlayersList(p) { saveStorageData(APP_ID + '.players', p); }

function getCurrentUser() {
    const u = getStorageData(APP_ID + '.currentUser', null);
    if (!u || typeof u.name !== 'string' || !u.name) return null;
    return u;
}

function setCurrentUser(u) { saveStorageData(APP_ID + '.currentUser', u); }

const normName = name => name.trim().toLowerCase();
const calcTotal = best => Object.values(best || {}).reduce((a, b) => a + (Number(b) || 0), 0);

function makePlayerObj(name) {
    return { name, best: {}, passed: {}, total: 0, games: 0, last: null };
}

function findPlayer(name) {
    return getAllPlayers()[normName(name)] || makePlayerObj(name);
}

function getBestScore(name, subKey) {
    const p = findPlayer(name);
    return p.best ? (Number(p.best[subKey]) || 0) : 0;
}

function checkAllOpen() { return getStorageData(APP_ID + '.openAll', false) === true; }
function toggleAllOpen(v) { saveStorageData(APP_ID + '.openAll', !!v); }

function canPlayLevel(name, subKey) {
    if (checkAllOpen()) return true;
    if (!name) return false;
    const i = ORDER.indexOf(subKey);
    if (i <= 0) return true;
    const p = findPlayer(name);
    return !!(p.passed && p.passed[ORDER[i - 1]]);
}

function getMaxLevel(player) {
    let last = ORDER[0];
    ORDER.forEach((k, i) => { if (i === 0 || (player.passed && player.passed[ORDER[i - 1]])) last = k; });
    return last;
}

function choosePlayer(name) {
    const players = getAllPlayers();
    let p = players[normName(name)];
    if (!p) { p = makePlayerObj(name); players[normName(name)] = p; updatePlayersList(players); }
    setCurrentUser({ name: p.name, level: getMaxLevel(p), score: calcTotal(p.best) });
    return p;
}

function saveMatchResult(name, subKey, score, passed) {
    const key = normName(name);
    const players = getAllPlayers();
    const p = players[key] || makePlayerObj(name);
    p.best = p.best || {};
    p.passed = p.passed || {};

    const prev = Number(p.best[subKey]) || 0;
    const record = score > prev && score > 0;
    if (record || p.best[subKey] === undefined) p.best[subKey] = Math.max(prev, score);
    if (passed) p.passed[subKey] = true;

    p.total = calcTotal(p.best);
    p.games = (Number(p.games) || 0) + 1;
    p.last = new Date().toISOString();

    players[key] = p;
    updatePlayersList(players);
    setCurrentUser({ name: p.name, level: getMaxLevel(p), score: p.total });

    const totals = Object.values(players).map(x => calcTotal(x.best)).sort((a, b) => b - a);
    return {
        record, best: p.best[subKey], total: p.total,
        rank: totals.indexOf(p.total) + 1, count: totals.length,
        allPassed: ORDER.every(k => p.passed[k])
    };
}

const byId = id => document.getElementById(id);

let currentPlayer = '';
(function loadPlayer() {
    const user = getCurrentUser();
    currentPlayer = user ? user.name : '';
})();
