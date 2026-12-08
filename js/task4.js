const wordsForm = document.querySelector('#wordsForm');
const wordsInput = document.querySelector('#wordsInput');
const resetButton = document.querySelector('#resetButton');
const resultWords = document.querySelector('#resultWords');
const boardField = document.querySelector('#boardField');
const sourceField = document.querySelector('#sourceField');

const dragThreshold = 4;
let sortedKeys = [];
let dragState = null;
let currentResultFontSize = 1.6;
let initialGroupColor = '';

const dashPattern = /[-\u2010-\u2015\u2212]+/;

function splitWords(text) {
    return text.split(dashPattern).map(word => word.trim()).filter(Boolean);
}

function isNumber(word) {
    return /^\d+([.,]\d+)?$/.test(word);
}

function startsWithCapital(word) {
    const firstLetter = word[0];
    return firstLetter !== firstLetter.toLowerCase();
}

function toNumber(word) {
    return Number(word.replace(',', '.'));
}

function compareWords(first, second) {
    return first.localeCompare(second, 'ru');
}

function addGroup(wordsMap, group, prefix) {
    group.forEach((word, index) => {
        const key = prefix + (index + 1);
        wordsMap[key] = word;
        sortedKeys.push(key);
    });
}

function buildWordsMap(text) {
    const words = splitWords(text);
    const lowerWords = words.filter(word => !isNumber(word) && !startsWithCapital(word)).sort(compareWords);
    const upperWords = words.filter(word => !isNumber(word) && startsWithCapital(word)).sort(compareWords);
    const numbers = words.filter(isNumber).sort((first, second) => toNumber(first) - toNumber(second));

    const wordsMap = {};
    sortedKeys = [];
    addGroup(wordsMap, lowerWords, 'a');
    addGroup(wordsMap, upperWords, 'b');
    addGroup(wordsMap, numbers, 'n');
    return wordsMap;
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomColor() {
    const hue = randomInt(0, 359);
    const saturation = randomInt(50, 95);
    const lightness = randomInt(28, 52);
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

function createChip(key, word, color) {
    const chip = document.createElement('span');
    chip.className = 'words__chip';
    chip.textContent = word;
    chip.dataset.key = key;
    chip.dataset.initialColor = color;
    chip.style.setProperty('--chip-color', color);
    chip.addEventListener('pointerdown', handlePointerDown);
    return chip;
}

function fitResultWords() {
    if (!resultWords.children.length) return;
    while (resultWords.scrollHeight > resultWords.clientHeight && currentResultFontSize > 0.6) {
        currentResultFontSize = Number((currentResultFontSize - 0.05).toFixed(2));
        resultWords.style.setProperty('--word-font-size', `${currentResultFontSize}rem`);
    }
}

function showWord(chip) {
    const word = document.createElement('span');
    word.className = 'words__word';
    word.textContent = chip.textContent;
    word.style.setProperty('--chip-color', chip.style.getPropertyValue('--chip-color'));
    resultWords.append(word);

    fitResultWords();
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function findDropField(chipRect) {
    const centerX = chipRect.left + chipRect.width / 2;
    const centerY = chipRect.top + chipRect.height / 2;

    return [boardField, sourceField].find(field => {
        const fieldRect = field.getBoundingClientRect();
        return centerX >= fieldRect.left && centerX <= fieldRect.right
            && centerY >= fieldRect.top && centerY <= fieldRect.bottom;
    });
}

function placeOnBoard(chip, chipRect) {
    const boardRect = boardField.getBoundingClientRect();
    const left = clamp(chipRect.left - boardRect.left - boardField.clientLeft, 0, boardField.clientWidth - chipRect.width);
    const top = clamp(chipRect.top - boardRect.top - boardField.clientTop, 0, boardField.clientHeight - chipRect.height);

    if (chip.parentElement === sourceField) {
        chip.style.setProperty('--chip-color', getRandomColor());
    }

    chip.classList.add('words__chip_placed');
    chip.style.left = `${left / boardField.clientWidth * 100}%`;
    chip.style.top = `${top / boardField.clientHeight * 100}%`;
    boardField.append(chip);
}

function returnToSource(chip) {
    chip.classList.remove('words__chip_placed');
    chip.style.left = '';
    chip.style.top = '';
    chip.style.setProperty('--chip-color', chip.dataset.initialColor);

    const chipPosition = sortedKeys.indexOf(chip.dataset.key);
    const nextChip = [...sourceField.children].find(otherChip => {
        return otherChip !== chip && sortedKeys.indexOf(otherChip.dataset.key) > chipPosition;
    });
    sourceField.insertBefore(chip, nextChip || null);
}

function handlePointerDown(event) {
    if (event.button !== 0) {
        return;
    }

    const chip = event.currentTarget;
    const chipRect = chip.getBoundingClientRect();

    dragState = {
        chip,
        startX: event.clientX,
        startY: event.clientY,
        shiftX: event.clientX - chipRect.left,
        shiftY: event.clientY - chipRect.top,
        originField: chip.parentElement,
        originLeft: chip.style.left,
        originTop: chip.style.top,
        isMoving: false
    };

    chip.setPointerCapture(event.pointerId);
    chip.addEventListener('pointermove', handlePointerMove);
    chip.addEventListener('pointerup', handlePointerUp);
    chip.addEventListener('pointercancel', handlePointerCancel);
}

function handlePointerMove(event) {
    const { chip, startX, startY, shiftX, shiftY } = dragState;

    if (!dragState.isMoving) {
        const distance = Math.hypot(event.clientX - startX, event.clientY - startY);
        if (distance < dragThreshold) {
            return;
        }
        dragState.isMoving = true;
        chip.classList.add('words__chip_dragging');
    }

    chip.style.left = `${event.clientX - shiftX}px`;
    chip.style.top = `${event.clientY - shiftY}px`;
}

function finishDrag(shouldDrop) {
    const { chip, isMoving, originField, originLeft, originTop } = dragState;
    const chipRect = chip.getBoundingClientRect();

    chip.removeEventListener('pointermove', handlePointerMove);
    chip.removeEventListener('pointerup', handlePointerUp);
    chip.removeEventListener('pointercancel', handlePointerCancel);
    dragState = null;

    if (!isMoving) {
        if (shouldDrop && chip.parentElement === boardField) {
            showWord(chip);
        }
        return;
    }

    chip.classList.remove('words__chip_dragging');
    const dropField = shouldDrop ? findDropField(chipRect) : null;

    if (dropField === boardField) {
        placeOnBoard(chip, chipRect);
    } else if (dropField === sourceField || originField === sourceField) {
        returnToSource(chip);
    } else {
        chip.style.left = originLeft;
        chip.style.top = originTop;
    }
}

function handlePointerUp() {
    finishDrag(true);
}

function handlePointerCancel() {
    finishDrag(false);
}

function resetResultBlock() {
    currentResultFontSize = 1.6;
    resultWords.style.removeProperty('--word-font-size');
    resultWords.replaceChildren();
}

function clearAll() {
    sortedKeys = [];
    resetResultBlock();
    boardField.replaceChildren();
    sourceField.replaceChildren();
}

wordsForm.addEventListener('submit', event => {
    event.preventDefault();

    const text = wordsInput.value.trim();
    if (!text) {
        return;
    }

    const wordsMap = buildWordsMap(text);
    resetResultBlock();
    boardField.replaceChildren();

    initialGroupColor = getRandomColor();
    sourceField.replaceChildren(...sortedKeys.map(key => createChip(key, wordsMap[key], initialGroupColor)));
});

resetButton.addEventListener('click', () => {
    clearAll();
    wordsInput.value = '';
    wordsInput.focus();
});