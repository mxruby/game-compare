/** Управление текущим сравнением игр (не более четырёх). */
(function () {
    "use strict";

    const { GAMES, GENRE_LABELS, PLATFORM_LABELS } = window.GameCompareData;
    const storage = window.GameCompareStorage;
    const MAX_GAMES = 4;
    const CRITERIA = [
        ["aesthetic", "Эстетика"],
        ["mechanics", "Механика"],
        ["story", "История"],
        ["technology", "Технология"],
        ["music", "Музыка"],
        ["atmosphere", "Атмосфера / общее впечатление"]
    ];

    const picker = document.querySelector("#game-picker");
    const addButton = document.querySelector("#add-game-button");
    const clearButton = document.querySelector("#clear-comparison-button");
    const counter = document.querySelector("#comparison-counter");
    const feedback = document.querySelector("#comparison-feedback");
    const emptyState = document.querySelector("#comparison-empty");
    const tableWrap = document.querySelector("#comparison-table-wrap");
    const tableBody = document.querySelector("#comparison-table-body");
    let selectedIds = storage.getCurrentComparison().filter((id) => GAMES.some((game) => game.id === id));

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
    }

    function getGame(id) {
        return GAMES.find((game) => game.id === id);
    }

    function saveSelection() {
        const result = storage.setCurrentComparison(selectedIds);
        if (!result.success) {
            feedback.textContent = result.error;
            return false;
        }
        return true;
    }

    function renderPicker() {
        const available = GAMES.filter((game) => !selectedIds.includes(game.id));
        picker.innerHTML = [
            '<option value="">Выбери игру…</option>',
            ...available.map((game) => `<option value="${escapeHTML(game.id)}">${escapeHTML(game.title)} (${game.releaseYear})</option>`)
        ].join("");
        picker.disabled = selectedIds.length >= MAX_GAMES || available.length === 0;
        addButton.disabled = picker.disabled;
        addButton.textContent = selectedIds.length >= MAX_GAMES ? "Достигнут лимит" : "Добавить игру";
        counter.textContent = `${selectedIds.length} / ${MAX_GAMES}`;
        clearButton.disabled = selectedIds.length === 0;
    }

    function renderGameHeader(game) {
        return `<div class="comparison-game-head">
            <img class="comparison-game-head__cover" src="${escapeHTML(game.cover)}" alt="Обложка ${escapeHTML(game.title)}" loading="lazy">
            <span class="comparison-game-head__title">${escapeHTML(game.title)}</span>
            <button class="comparison-remove" type="button" data-remove="${escapeHTML(game.id)}" aria-label="Убрать ${escapeHTML(game.title)} из сравнения">Убрать ×</button>
        </div>`;
    }

    function renderValueRow(label, values) {
        return `<tr><th scope="row">${escapeHTML(label)}</th>${values.map((value) => `<td><div class="comparison-value">${value}</div></td>`).join("")}</tr>`;
    }

    function renderRatingRow(label, summaries, key) {
        const values = summaries.map((summary) => {
            const score = key === "overall" ? summary.overall : summary.criteria?.[key];
            if (score === null || score === undefined) {
                return '<span class="comparison-rating comparison-rating--empty">Нет оценки</span>';
            }
            const count = key === "overall"
                ? `<span class="comparison-rating-count">${summary.count} ${getReviewWord(summary.count)}</span>` : "";
            return `<span class="comparison-rating">${score.toFixed(2)} / 10</span>${count}`;
        });
        return `<tr><th scope="row">${escapeHTML(label)}</th>${values.map((value) => `<td>${value}</td>`).join("")}</tr>`;
    }

    function getReviewWord(count) {
        const lastTwo = count % 100;
        const last = count % 10;
        if (lastTwo >= 11 && lastTwo <= 14) return "отзывов";
        if (last === 1) return "отзыв";
        if (last >= 2 && last <= 4) return "отзыва";
        return "отзывов";
    }

    function renderComparison() {
        const games = selectedIds.map(getGame).filter(Boolean);
        emptyState.hidden = games.length > 0;
        tableWrap.hidden = games.length === 0;
        if (!games.length) {
            tableBody.innerHTML = "";
            return;
        }

        const summaries = games.map((game) => storage.getGameRatingSummary(game.id));
        const headers = `<tr><th scope="col">Характеристика</th>${games.map((game) => `<th scope="col">${renderGameHeader(game)}</th>`).join("")}</tr>`;
        const specs = [
            ["Жанры", (game) => game.genres.map((id) => GENRE_LABELS[id] || id).join(", ")],
            ["Разработчик", (game) => game.developer],
            ["Издатель", (game) => game.publisher],
            ["Год выхода", (game) => String(game.releaseYear)],
            ["Платформы", (game) => game.platforms.map((id) => PLATFORM_LABELS[id] || id).join(", ")],
            ["Описание", (game) => game.fullDescription || game.description]
        ];
        const rows = specs.map(([label, getter]) => renderValueRow(label, games.map((game) => escapeHTML(getter(game))))).join("");
        const ratings = renderRatingRow("Общий рейтинг", summaries, "overall") +
            CRITERIA.map(([key, label]) => renderRatingRow(label, summaries, key)).join("");
        tableBody.innerHTML = headers + rows + ratings;

        tableBody.querySelectorAll("img").forEach((image) => {
            image.addEventListener("error", () => {
                image.hidden = true;
                image.alt = "Обложка недоступна";
            }, { once: true });
        });
    }

    function render() {
        renderPicker();
        renderComparison();
    }

    addButton.addEventListener("click", () => {
        const id = picker.value;
        if (!id) {
            feedback.textContent = "Сначала выбери игру из списка.";
            return;
        }
        if (!getGame(id) || selectedIds.includes(id)) {
            feedback.textContent = "Эта игра уже добавлена или отсутствует в каталоге.";
            return;
        }
        if (selectedIds.length >= MAX_GAMES) {
            feedback.textContent = "В одном сравнении можно разместить не более четырёх игр.";
            return;
        }
        selectedIds.push(id);
        if (!saveSelection()) {
            selectedIds = selectedIds.filter((gameId) => gameId !== id);
            return;
        }
        feedback.textContent = "Игра добавлена в сравнение.";
        render();
    });

    clearButton.addEventListener("click", () => {
        const previousIds = [...selectedIds];
        selectedIds = [];
        if (!saveSelection()) {
            selectedIds = previousIds;
            return;
        }
        feedback.textContent = "Состав сравнения очищен.";
        render();
    });

    tableBody.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-remove]");
        if (!button) return;
        const previousIds = [...selectedIds];
        const id = button.dataset.remove;
        selectedIds = selectedIds.filter((gameId) => gameId !== id);
        if (!saveSelection()) {
            selectedIds = previousIds;
            return;
        }
        feedback.textContent = "Игра удалена из сравнения.";
        render();
    });

    const storageStatus = storage.getStorageStatus();
    if (!storageStatus.usable) {
        feedback.textContent = storageStatus.error || "LocalStorage недоступен: изменения состава сравнения не сохранятся.";
    }
    render();
})();
