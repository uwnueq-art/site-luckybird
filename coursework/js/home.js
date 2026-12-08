'use strict';

function drawMenu() {
    const hasPlayer = Boolean(currentPlayer);
    byId('player-text').textContent = hasPlayer
        ? `Игрок: ${currentPlayer}`
        : 'Перед тем как начать играть, добавьте игрока.';
    byId('btn-player').textContent = hasPlayer ? 'Сменить игрока' : 'Добавить участника или выбрать';
    byId('btn-player').title = 'Переход на страницу добавления игрока';
    byId('menu-hint').textContent = hasPlayer
        ? 'Чтобы перейти на следующий подуровень, сначала пройдите предыдущий.'
        : '';
    byId('menu-open-all').checked = checkAllOpen();

    const grid = byId('menu-grid');
    grid.innerHTML = '';
    Object.keys(LEVELS).forEach(l => {
        const group = document.createElement('div');
        group.className = 'menu-level-group';
        const h = document.createElement('h3');
        h.textContent = LEVEL_TITLES[l];
        group.appendChild(h);
        for (let n = 1; n <= LEVELS[l]; n++) {
            const k = l + '.' + n;
            const b = document.createElement('button');
            const open = canPlayLevel(currentPlayer, k);
            b.textContent = `${k} ${SUB[k].name}` + (open ? '' : ' (закрыто)');
            b.disabled = !open;
            b.title = open
                ? 'Начать прохождение этого задания'
                : (!hasPlayer ? 'Сначала добавьте игрока' : 'Задание пока недоступно');
            b.onclick = () => { location.href = 'pages/game.html?task=' + k; };
            group.appendChild(b);
        }
        grid.appendChild(group);
    });
}

function initWaveTitle() {
    const title = document.querySelector('.home-page h1');
    if (!title) return;
    const text = title.textContent;

    function runWave() {
        title.innerHTML = text
            .split('')
            .map((char, i) =>
                char === ' '
                    ? '<span class="wave-space">&nbsp;</span>'
                    : `<span class="wave-letter" style="animation-delay:${(i * 0.05).toFixed(2)}s">${char}</span>`
            )
            .join('');
    }

    runWave();
    title.addEventListener('mouseenter', runWave);
}

function startHome() {
    byId('btn-player').addEventListener('click', () => { location.href = 'pages/player.html'; });
    byId('menu-open-all').addEventListener('change', e => {
        toggleAllOpen(e.target.checked);
        refreshNav();
        initWaveTitle();
        drawMenu();
    });
    initWaveTitle();
    drawMenu();
}

startHome();
