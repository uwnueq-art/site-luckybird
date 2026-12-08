'use strict';

let score = 0;
let level = 1;
let sub = 1;
let bestStored = 0;
let placedCount = 0;
let totalToPlace = 0;
let locked = true;
let lives = 3;
let maxLives = 3;

const timers = { intervals: [], timeouts: [], raf: null };

const getTaskConfig = () => {
    return Object.assign({}, SUB[level + '.' + sub]);
};

const getRand = n => Math.floor(Math.random() * n);
const getRandomItem = arr => arr[getRand(arr.length)];

function mixArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = getRand(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

const limitNum = (v, min, max) => Math.max(min, Math.min(max, v));

function runLater(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.timeouts.push(id);
    return id;
}

function runEvery(fn, ms) {
    const id = setInterval(fn, ms);
    timers.intervals.push(id);
    return id;
}

function clearTimers() {
    timers.intervals.forEach(clearInterval);
    timers.timeouts.forEach(clearTimeout);
    timers.intervals = [];
    timers.timeouts = [];
    if (timers.raf) { cancelAnimationFrame(timers.raf); timers.raf = null; }
    document.removeEventListener('keydown', handleArrows);
    window.removeEventListener('wheel', handleWheel);
}

function showMsg(text, kind) {
    const el = byId('feedback');
    if (!el) return;
    el.textContent = text;
    el.className = 'feedback ' + (kind || '');
}

function refreshTopBar() {
    byId('global-score').textContent = score;
    byId('sublevel-indicator').textContent = `${level}.${sub}`;
    byId('best-score').textContent = Math.max(bestStored, score);
}

function drawHearts() {
    byId('lives').textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, maxLives - lives));
}

function changeScore(delta) {
    score = Math.max(0, score + delta);
    refreshTopBar();
}

function wrongAnswer(delta) {
    changeScore(delta);
    lives--;
    drawHearts();
    if (lives <= 0) stopRound('lives');
}

function shakeEl(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
}

function closeResultBox() {
    byId('result-panel').classList.add('hidden');
    byId('level-content').classList.remove('game-over');
    byId('record-mascot')?.classList.remove('show');
    byId('lose-mascot')?.classList.remove('show');
    byId('norm-mascot')?.classList.remove('show');
}

function getNextTask(l, s) {
    if (s < LEVELS[l]) return { key: `${l}.${s + 1}`, label: `Дальше: ${l}.${s + 1}`, fn: () => launchTask(l, s + 1) };
    if (LEVELS[l + 1]) return { key: `${l + 1}.1`, label: `К уровню ${l + 1} (${l + 1}.1)`, fn: () => launchTask(l + 1, 1) };
    return null;
}

function stopRound(reason) {
    if (locked) return;
    locked = true;
    clearTimers();
    drawClock();
    byId('level-content').classList.add('game-over');

    const l = level, s = sub, k = l + '.' + s;
    const passed = score >= getTaskConfig().pass;
    const need = getTaskConfig().pass;
    const r = currentPlayer
        ? saveMatchResult(currentPlayer, k, score, passed)
        : { record: false, best: score, total: score, rank: 1, count: 1, allPassed: false };
    bestStored = r.best;
    refreshTopBar();
    drawLevelTabs();

    byId('res-title').textContent = { time: 'Время вышло', lives: 'Жизни кончились', manual: 'Игра завершена' }[reason] || 'Игра окончена';
    byId('res-score').textContent = score;
    byId('res-best').textContent = r.best;
    byId('res-record').textContent = r.record ? 'Новый рекорд!' : '';
    const isLose = !passed || reason === 'lives';
    const isRecord = !isLose && r.record;
    const isNormal = !isLose && !r.record;
    
    byId('record-mascot')?.classList.toggle('show', isRecord);
    byId('lose-mascot')?.classList.toggle('show', isLose);
    byId('norm-mascot')?.classList.toggle('show', isNormal);
    byId('res-total').textContent = r.total;
    byId('res-rank').textContent = `${r.rank} из ${r.count}`;

    const next = getNextTask(l, s);
    const pass = byId('res-pass');
    if (passed) {
        pass.textContent = r.allPassed ? 'Все подуровни пройдены!' : 'Подуровень пройден';
        pass.className = 'res-pass ok';
    } else {
        pass.textContent = `Чтобы пройти дальше, нужно ${need} очков`;
        pass.className = 'res-pass bad';
    }

    const box = byId('res-actions');
    box.innerHTML = '';
    const addBtn = (label, fn, primary, titleText) => {
        const b = document.createElement('button');
        b.textContent = label;
        if (primary) b.classList.add('primary');
        b.onclick = fn;
        if (titleText) b.title = titleText;
        box.appendChild(b);
    };
    addBtn('Играть заново', () => launchTask(l, s), true, 'Начать этот же подуровень сначала');
    if (next && canPlayLevel(currentPlayer, next.key)) addBtn(next.label, next.fn, false, 'Перейти к следующему заданию');
    byId('result-panel').classList.remove('hidden');
}

function finishEarly() {
    if (!locked) stopRound('manual');
}

function drawLevelTabs() {
    const nav = byId('level-nav');
    nav.innerHTML = '';
    Object.keys(LEVELS).forEach(l => {
        const group = document.createElement('div');
        group.className = 'nav-group';
        for (let n = 1; n <= LEVELS[l]; n++) {
            const k = l + '.' + n;
            const b = document.createElement('button');
            b.textContent = k;
            const open = canPlayLevel(currentPlayer, k);
            b.disabled = !open;
            b.title = open ? `Переключиться на задание ${k}` : 'Сначала пройдите предыдущее задание';
            if (+l === level && n === sub) b.classList.add('active');
            b.onclick = () => launchTask(+l, n);
            group.appendChild(b);
        }
        nav.appendChild(group);
    });
}

function launchTask(l, s) {
    if (!canPlayLevel(currentPlayer, l + '.' + s)) return;
    clearTimers();
    closeResultBox();
    level = l; sub = s;
    score = 0; placedCount = 0; totalToPlace = 0;
    maxLives = lives = 3;
    bestStored = getBestScore(currentPlayer, l + '.' + s);
    locked = false;
    byId('level-content').innerHTML = '';
    try { history.replaceState(null, '', '?task=' + l + '.' + s); } catch (e) {}
    refreshTopBar();
    drawHearts();
    drawLevelTabs();
    fillSideInfo();

    if (l === 1) startStage1();
    if (l === 2) startStage2();
    if (l === 3) startStage3();
    runClock(getTaskConfig().time);
}

function fillSideInfo() {
    const c = getTaskConfig();
    const minus = n => String(n).replace('-', '−');
    byId('panel-title').textContent = `${level}.${sub} ${c.name}`;

    const pts = [`Верно: +${c.ok}`];
    if (c.bad) pts.push(`Ошибка: ${minus(c.bad)} и одна жизнь`);
    if (c.trap) pts.push(`Красная фигура: ${minus(c.trap)} и одна жизнь`);
    pts.push(`Для следующего: ${c.pass} очков за ${c.time} с`);
    byId('points-list').innerHTML = pts.map(t => `<li>${t}</li>`).join('');
    byId('rules-list').innerHTML = c.rules.map(t => `<li>${t}</li>`).join('');
    byId('rules-box').open = window.innerWidth >= 860;
}

let deadline = 0, timeTotal = 0;

function getSecLeft() {
    return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function drawClock() {
    const left = getSecLeft();
    const m = Math.floor(left / 60), sec = left % 60;
    byId('time-left').textContent = `${m}:${String(sec).padStart(2, '0')}`;
    byId('time-left').classList.toggle('time-low', left <= 10);
    byId('time-bar-fill').classList.toggle('time-low', left <= 10);
    byId('time-bar-fill').style.width = (timeTotal ? left / timeTotal * 100 : 0) + '%';
}

function runClock(seconds) {
    timeTotal = seconds;
    deadline = Date.now() + seconds * 1000;
    drawClock();
    runEvery(() => {
        drawClock();
        if (getSecLeft() <= 0) stopRound('time');
    }, 250);
}

(function startGame() {
    if (!currentPlayer && !checkAllOpen()) { location.replace('player.html'); return; }

    const side = byId('side-open-all');
    side.checked = checkAllOpen();
    side.addEventListener('change', e => {
        toggleAllOpen(e.target.checked);
        if (!currentPlayer && !e.target.checked) { location.href = 'player.html'; return; }
        drawLevelTabs();
    });
    byId('btn-finish').addEventListener('click', finishEarly);

    let key = new URLSearchParams(location.search).get('task');
    if (!SUB[key] || !canPlayLevel(currentPlayer, key)) key = getMaxLevel(findPlayer(currentPlayer));
    const [l, s] = key.split('.').map(Number);
    launchTask(l, s);
})();
