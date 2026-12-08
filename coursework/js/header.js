'use strict';

function refreshNav() {
    const badge = byId('player-badge');
    if (badge) badge.textContent = currentPlayer || 'не выбран';
    const sw = byId('switch-player');
    if (sw) sw.textContent = currentPlayer ? 'Сменить игрока' : 'Выбрать игрока';

    const play = byId('tab-play');
    if (!play) return;
    if (!play.dataset.game) play.dataset.game = play.getAttribute('href');
    const canPlay = currentPlayer || checkAllOpen();
    play.href = canPlay ? play.dataset.game : play.dataset.auth;
    play.title = canPlay ? 'Переход к игре' : 'Переход на авторизацию';
}

refreshNav();

function openRules() {
    let dialog = byId('rules-dialog');
    if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'rules-dialog';
        dialog.className = 'rules-dialog';
        dialog.innerHTML = '<div class="rules-body"><h2>Правила игры</h2>' + RULES_HTML +
            '<button class="primary" id="rules-close" type="button" title="Закрыть окно с правилами">Закрыть</button></div>';
        document.body.appendChild(dialog);
        byId('rules-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    }
    dialog.showModal();
}

byId('btn-rules').addEventListener('click', openRules);
