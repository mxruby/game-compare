/** Динамическая страница игры и интерфейс пользовательских отзывов. */
(function () {
    "use strict";

    const data = window.GameCompareData;
    const storage = window.GameCompareStorage;
    const loading = document.querySelector("#game-loading");
    const content = document.querySelector("#game-content");
    const errorSection = document.querySelector("#game-error");

    const CRITERIA = [
        { key: "aesthetic", label: "Эстетика" },
        { key: "mechanics", label: "Механика" },
        { key: "story", label: "История" },
        { key: "technology", label: "Технология" },
        { key: "music", label: "Музыка" },
        { key: "atmosphere", label: "Атмосфера / общее впечатление" }
    ];

    const GENRE_LABELS = data?.GENRE_LABELS || {};
    const PLATFORM_LABELS = data?.PLATFORM_LABELS || {};
    const form = document.querySelector("#review-form");
    const formMessage = document.querySelector("#form-message");
    const storageNotice = document.querySelector("#storage-notice");
    const editingId = document.querySelector("#editing-review-id");
    const saveButton = document.querySelector("#save-review-button");
    const cancelEditButton = document.querySelector("#cancel-edit-button");
    const sliders = CRITERIA.map(({ key }) => document.querySelector(`#${key}`));
    let resettingFormProgrammatically = false;

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
    }

    function formatScore(value) {
        return Number(value).toFixed(2);
    }

    function showError(title, message) {
        loading.hidden = true;
        content.hidden = true;
        errorSection.hidden = false;
        document.querySelector("#game-error-title").textContent = title;
        document.querySelector("#game-error-text").textContent = message;
        document.title = `${title} — GameCompare`;
    }

    function renderGame(game) {
        const titleParts = game.title.split(/\s+/);
        const firstPart = titleParts.shift() || game.title;
        document.querySelector("#game-title").innerHTML = `${escapeHTML(firstPart)} <span>${escapeHTML(titleParts.join(" "))}</span>`;
        document.querySelector("#game-eyebrow").textContent = `Карточка игры · ${game.genres.map((id) => GENRE_LABELS[id] || id).join(" · ")}`;
        document.querySelector("#game-lead").textContent = game.description;
        document.querySelector("#game-meta").innerHTML = `
            <span><strong>Разработчик:</strong> ${escapeHTML(game.developer)}</span>
            <span><strong>Издатель:</strong> ${escapeHTML(game.publisher)}</span>
            <span><strong>Год выхода:</strong> ${game.releaseYear}</span>`;

        const cover = document.querySelector("#game-cover");
        cover.src = game.cover;
        cover.alt = `Обложка игры ${game.title}`;
        cover.addEventListener("error", () => {
            cover.hidden = true;
            cover.parentElement.classList.add("game-cover-wrap--placeholder");
        }, { once: true });

        const description = game.fullDescription || game.description;
        document.querySelector("#game-description").innerHTML = description
            .split(/\n+/).filter(Boolean)
            .map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join("");

        const specs = [
            ["Жанр", game.genres.map((id) => GENRE_LABELS[id] || id).join(", ")],
            ["Разработчик", game.developer],
            ["Издатель", game.publisher],
            ["Год выхода", game.releaseYear],
            ["Платформы", game.platforms.map((id) => PLATFORM_LABELS[id] || id).join(", ")]
        ];
        document.querySelector("#game-specs-list").innerHTML = specs.map(([label, value]) => `
            <div class="game-spec"><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("");

        document.title = `${game.title} — GameCompare`;
        document.querySelector('meta[name="description"]').content = `${game.title} — характеристики, оценки и отзывы на GameCompare.`;
    }

    function renderRatingSummary(summary) {
        const overallElement = document.querySelector("#average-overall");
        const countElement = document.querySelector("#rating-count");
        const criteriaElement = document.querySelector("#criteria-average");

        if (!summary || summary.count === 0) {
            overallElement.textContent = "Нет оценки";
            countElement.textContent = "Пока нет отзывов";
            criteriaElement.innerHTML = CRITERIA.map(({ label }) => `
                <div class="criteria-average__item"><span>${escapeHTML(label)}</span><strong>—</strong></div>`).join("");
            return;
        }

        overallElement.textContent = formatScore(summary.overall);
        countElement.textContent = `${summary.count} ${getReviewWord(summary.count)}`;
        criteriaElement.innerHTML = CRITERIA.map(({ key, label }) => `
            <div class="criteria-average__item">
                <span>${escapeHTML(label)}</span>
                <div class="criteria-average__track"><span style="width:${summary.criteria[key] * 10}%"></span></div>
                <strong>${formatScore(summary.criteria[key])}</strong>
            </div>`).join("");
    }

    function getReviewWord(count) {
        const lastTwo = count % 100;
        const last = count % 10;
        if (lastTwo >= 11 && lastTwo <= 14) return "отзывов";
        if (last === 1) return "отзыв";
        if (last >= 2 && last <= 4) return "отзыва";
        return "отзывов";
    }

    function formatDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "Дата неизвестна";
        return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(date);
    }

    function renderReviews(reviews) {
        const list = document.querySelector("#reviews-list");
        if (!reviews.length) {
            list.innerHTML = '<p class="reviews-empty">Пока никто не оставил отзыв. Будь первым!</p>';
            return;
        }

        list.innerHTML = [...reviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((review) => `
            <article class="review-card" data-review-id="${escapeHTML(review.id)}">
                <div class="review-card__header">
                    <div><h3>${escapeHTML(review.review.nickname || "Анонимный игрок")}</h3><time datetime="${escapeHTML(review.createdAt)}">${escapeHTML(formatDate(review.createdAt))}</time></div>
                    <strong class="review-card__score">${formatScore(review.overall)} / 10</strong>
                </div>
                <div class="review-card__scores">${CRITERIA.map(({ key, label }) => `<span>${escapeHTML(label)}: <b>${review.scores[key]}/10</b></span>`).join("")}</div>
                ${review.review.spoilers ? '<p class="review-spoiler">В отзыве есть спойлеры</p>' : ""}
                <p class="review-card__text">${escapeHTML(review.review.text).replace(/\n/g, "<br>")}</p>
                <p class="review-card__recommend">${review.review.recommendation === "yes" ? "Рекомендует игру" : review.review.recommendation === "no" ? "Не рекомендует игру" : "Рекомендация зависит от игрока"}</p>
                <div class="review-card__actions">
                    <button class="review-action" type="button" data-action="edit" data-id="${escapeHTML(review.id)}">Редактировать</button>
                    <button class="review-action review-action--delete" type="button" data-action="delete" data-id="${escapeHTML(review.id)}">Удалить</button>
                </div>
            </article>`).join("");
    }

    function refreshReviews() {
        const reviews = storage.getReviews(game.id);
        renderRatingSummary(storage.getGameRatingSummary(game.id));
        renderReviews(reviews);
    }

    function updateLiveScores() {
        const values = sliders.map((slider) => Number(slider.value));
        CRITERIA.forEach(({ key }, index) => {
            document.querySelector(`#${key}-value`).textContent = values[index];
        });
        document.querySelector("#form-overall").textContent = formatScore(
            values.reduce((sum, value) => sum + value, 0) / values.length
        );
    }

    function resetFormState() {
        editingId.value = "";
        resettingFormProgrammatically = true;
        form.reset();
        resettingFormProgrammatically = false;
        updateLiveScores();
        document.querySelector("#review-form-title").textContent = "Оценка и отзыв";
        saveButton.textContent = "Опубликовать отзыв";
        cancelEditButton.hidden = true;
        formMessage.textContent = "";
    }

    function fillForm(review) {
        document.querySelector("#player-name").value = review.review.nickname;
        CRITERIA.forEach(({ key }) => {
            document.querySelector(`#${key}`).value = review.scores[key];
        });
        document.querySelector("#review-text").value = review.review.text;
        const recommendation = document.querySelector(`input[name="recommend"][value="${review.review.recommendation}"]`);
        if (recommendation) recommendation.checked = true;
        document.querySelector("#spoilers").checked = review.review.spoilers;
        editingId.value = review.id;
        document.querySelector("#review-form-title").textContent = "Редактирование отзыва";
        saveButton.textContent = "Сохранить изменения";
        cancelEditButton.hidden = false;
        updateLiveScores();
        document.querySelector("#review").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    const params = new URLSearchParams(window.location.search);
    const gameId = params.get("id");
    if (!gameId) {
        showError("Игра не выбрана", "В адресе страницы отсутствует идентификатор игры. Выбери игру в каталоге.");
        return;
    }

    const game = data?.GAMES?.find((item) => item.id === gameId);
    if (!game) {
        showError("Игра не найдена", "В каталоге нет игры с таким идентификатором. Возможно, ссылка устарела.");
        return;
    }

    if (!storage) {
        showError("Хранилище недоступно", "Не удалось загрузить модуль сохранения отзывов.");
        return;
    }

    renderGame(game);
    loading.hidden = true;
    content.hidden = false;

    const storageStatus = storage.getStorageStatus();
    if (!storageStatus.usable) {
        storageNotice.hidden = false;
        storageNotice.textContent = `${storageStatus.error || "LocalStorage недоступен."} Просмотр страницы доступен, но сохранение отзывов временно отключено.`;
        saveButton.disabled = true;
    }

    sliders.forEach((slider) => slider.addEventListener("input", updateLiveScores));
    updateLiveScores();
    refreshReviews();

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const scores = {};
        CRITERIA.forEach(({ key }) => { scores[key] = Number(document.querySelector(`#${key}`).value); });
        const recommendation = form.querySelector('input[name="recommend"]:checked')?.value || "maybe";
        const payload = {
            scores,
            review: {
                nickname: document.querySelector("#player-name").value,
                text: document.querySelector("#review-text").value,
                recommendation,
                spoilers: document.querySelector("#spoilers").checked
            }
        };

        const result = editingId.value
            ? storage.updateReview(game.id, editingId.value, payload)
            : storage.createReview(game.id, payload);

        if (!result.success) {
            formMessage.textContent = result.error || "Не удалось сохранить отзыв.";
            formMessage.classList.add("form-message--error");
            return;
        }

        const wasEditing = Boolean(editingId.value);
        resetFormState();
        formMessage.classList.remove("form-message--error");
        formMessage.textContent = wasEditing ? "Изменения сохранены." : "Отзыв добавлен.";
        refreshReviews();
    });

    form.addEventListener("reset", () => {
        const shouldClearMessage = !resettingFormProgrammatically;
        window.requestAnimationFrame(() => {
            editingId.value = "";
            document.querySelector("#review-form-title").textContent = "Оценка и отзыв";
            saveButton.textContent = "Опубликовать отзыв";
            cancelEditButton.hidden = true;
            if (shouldClearMessage) formMessage.textContent = "";
            updateLiveScores();
        });
    });

    cancelEditButton.addEventListener("click", resetFormState);

    document.querySelector("#reviews-list").addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const reviewId = button.dataset.id;
        const action = button.dataset.action;

        if (action === "edit") {
            const review = storage.getReview(game.id, reviewId);
            if (review) fillForm(review);
        } else if (action === "delete") {
            if (!window.confirm("Удалить этот отзыв? Это действие нельзя отменить.")) return;
            const result = storage.deleteReview(game.id, reviewId);
            if (result.success) {
                if (editingId.value === reviewId) resetFormState();
                refreshReviews();
            } else {
                formMessage.textContent = result.error || "Не удалось удалить отзыв.";
            }
        }
    });
})();
