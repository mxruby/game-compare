/** GameCompare — конструктор игровых турниров. */
(function () {
    "use strict";

    const dataSource = window.GameCompareData;
    const storage = window.GameCompareStorage;
    if (!dataSource || !Array.isArray(dataSource.GAMES) || !storage) return;

    const GAMES = dataSource.GAMES;
    const gameById = new Map(GAMES.map((game) => [game.id, game]));
    const elements = {
        select: document.getElementById("tournament-select"),
        create: document.getElementById("tournament-create"),
        rename: document.getElementById("tournament-rename"),
        remove: document.getElementById("tournament-delete"),
        createPanel: document.getElementById("tournament-create-panel"),
        createClose: document.getElementById("tournament-create-close"),
        createEmpty: document.getElementById("tournament-empty-create"),
        nameInput: document.getElementById("tournament-name"),
        picker: document.getElementById("participant-picker"),
        participantCounter: document.getElementById("participant-counter"),
        createFeedback: document.getElementById("create-feedback"),
        save: document.getElementById("tournament-save"),
        cancel: document.getElementById("tournament-cancel"),
        empty: document.getElementById("tournament-empty"),
        content: document.getElementById("tournament-content"),
        name: document.getElementById("current-tournament-name"),
        subtitle: document.getElementById("tournament-subtitle"),
        status: document.getElementById("tournament-status"),
        participants: document.getElementById("tournament-participants"),
        choice: document.getElementById("attempt-choice"),
        resume: document.getElementById("attempt-resume"),
        restart: document.getElementById("attempt-restart"),
        ready: document.getElementById("tournament-ready"),
        start: document.getElementById("attempt-start"),
        arena: document.getElementById("match-arena"),
        round: document.getElementById("match-round"),
        matchCounter: document.getElementById("match-counter"),
        matchOptions: document.getElementById("match-options"),
        champion: document.getElementById("tournament-champion"),
        championCard: document.getElementById("champion-card"),
        again: document.getElementById("attempt-again"),
        history: document.getElementById("history-list"),
        historyCount: document.getElementById("history-count"),
        statistics: document.getElementById("statistics-body"),
        statisticsCount: document.getElementById("statistics-count"),
        feedback: document.getElementById("tournament-feedback")
    };

    let activeId = null;
    let selectedGameIds = new Set();
    let viewMode = "overview";

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, (char) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[char]);
    }

    function getGame(gameId) {
        return gameById.get(gameId) || null;
    }

    function getActiveTournament() {
        return activeId ? storage.getTournament(activeId) : null;
    }

    function showFeedback(message, isError) {
        elements.feedback.textContent = message || "";
        elements.feedback.classList.toggle("is-error", Boolean(isError));
    }

    function isValidParticipantCount(count) {
        return [2, 4, 8, 16].includes(count);
    }

    function formatDate(value) {
        if (!value) return "—";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "—";
        return new Intl.DateTimeFormat("ru-RU", {
            day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
        }).format(date);
    }

    function imageMarkup(game, className, alt) {
        if (!game || !game.cover) return "";
        return `<img class="${className}" src="${escapeHTML(game.cover)}" alt="${escapeHTML(alt || game.title)}" loading="lazy" onerror="this.hidden=true">`;
    }

    function renderPicker() {
        elements.picker.innerHTML = GAMES.map((game) => {
            const checked = selectedGameIds.has(game.id);
            const atLimit = selectedGameIds.size >= 16 && !checked;
            return `<label class="participant-card ${atLimit ? "is-limit" : ""}">
                <input type="checkbox" value="${escapeHTML(game.id)}" ${checked ? "checked" : ""} ${atLimit ? "disabled" : ""}>
                ${imageMarkup(game, "", `Обложка игры ${game.title}`)}
                <span class="participant-card__title">${escapeHTML(game.title)}</span>
            </label>`;
        }).join("");
        const count = selectedGameIds.size;
        elements.participantCounter.textContent = `${count} / 16`;
        elements.save.disabled = !isValidParticipantCount(count) || !elements.nameInput.value.trim();
        elements.createFeedback.textContent = isValidParticipantCount(count)
            ? "Состав подходит для проведения турнира."
            : "Выбери 2, 4, 8 или 16 игр.";
        elements.createFeedback.classList.toggle("is-error", count > 0 && !isValidParticipantCount(count));
    }

    function openCreatePanel() {
        selectedGameIds = new Set();
        elements.nameInput.value = "";
        elements.createPanel.hidden = false;
        elements.empty.hidden = true;
        renderPicker();
        elements.nameInput.focus();
        elements.createPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function closeCreatePanel() {
        elements.createPanel.hidden = true;
        render();
    }

    function renderParticipantList(tournament) {
        elements.participants.innerHTML = tournament.gameIds.map((id) => {
            const game = getGame(id);
            if (!game) return "";
            return `<span class="tournament-participant">${imageMarkup(game, "", `Обложка ${game.title}`)}<span>${escapeHTML(game.title)}</span></span>`;
        }).join("");
    }

    function renderHistory(tournament) {
        const attempts = [...tournament.attempts].sort((a, b) =>
            String(b.completedAt || "").localeCompare(String(a.completedAt || "")));
        elements.historyCount.textContent = `${attempts.length} ${attempts.length === 1 ? "попытка" : attempts.length >= 2 && attempts.length <= 4 ? "попытки" : "попыток"}`;
        if (!attempts.length) {
            elements.history.innerHTML = `<p class="history-empty">Завершённых прохождений пока нет.</p>`;
            return;
        }
        elements.history.innerHTML = attempts.map((attempt) => {
            const winner = getGame(attempt.winnerId);
            return `<article class="history-item">
                <time datetime="${escapeHTML(attempt.completedAt || "")}">${escapeHTML(formatDate(attempt.completedAt))}</time>
                <span class="history-item__winner">${winner ? imageMarkup(winner, "", `Обложка ${winner.title}`) : ""}<span>Победитель: ${escapeHTML(winner?.title || "Неизвестная игра")}</span></span>
            </article>`;
        }).join("");
    }

    function renderStatistics(tournament) {
        const stats = storage.getTournamentStatistics(tournament.id);
        const completedRuns = tournament.attempts.length;
        const runWord = completedRuns % 10 === 1 && completedRuns % 100 !== 11
            ? "прохождение"
            : completedRuns % 10 >= 2 && completedRuns % 10 <= 4 &&
                (completedRuns % 100 < 12 || completedRuns % 100 > 14)
                ? "прохождения" : "прохождений";
        elements.statisticsCount.textContent = `${completedRuns} завершённых ${runWord}`;
        if (!stats.length) {
            elements.statistics.innerHTML = `<tr><td colspan="5"><div class="statistics-empty">Статистика появится после первого завершённого турнира.</div></td></tr>`;
            return;
        }
        elements.statistics.innerHTML = stats.map((item, index) => `<tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.title)}</td>
            <td>${item.averagePlace.toFixed(2)}</td>
            <td>${item.wins}</td>
            <td>${item.runnerUps}</td>
        </tr>`).join("");
    }

    function renderChampion(attempt) {
        const winner = getGame(attempt.winnerId);
        elements.championCard.innerHTML = winner ? `<div class="champion-card">
            ${imageMarkup(winner, "", `Обложка победителя ${winner.title}`)}
            <span class="champion-card__name">${escapeHTML(winner.title)}</span>
            <span class="tournament-status">1 место</span>
        </div>` : `<p>Победитель не найден в каталоге.</p>`;
    }

    function getCurrentMatch(attempt) {
        const round = attempt.rounds[attempt.rounds.length - 1];
        if (!round) return null;
        const matchIndex = round.matches.findIndex((match) => match.winnerId === null);
        return matchIndex === -1 ? null : { round, match: round.matches[matchIndex], matchIndex };
    }

    function renderMatch(tournament) {
        const attempt = tournament.activeAttempt;
        const current = attempt ? getCurrentMatch(attempt) : null;
        if (!current) {
            showFeedback("Не удалось восстановить текущий матч. Попробуй перезагрузить страницу.", true);
            elements.arena.hidden = true;
            return;
        }
        elements.round.textContent = `Раунд ${current.round.number}`;
        elements.matchCounter.textContent = `Матч ${current.matchIndex + 1} из ${current.round.matches.length}`;
        elements.matchOptions.innerHTML = current.match.gameIds.map((id) => {
            const game = getGame(id);
            if (!game) return "";
            return `<button class="match-card" type="button" data-winner-id="${escapeHTML(game.id)}">
                ${imageMarkup(game, "", `Обложка игры ${game.title}`)}
                <span class="match-card__body"><span class="match-card__title">${escapeHTML(game.title)}</span><span class="match-card__hint">Выбрать победителем и отправить в следующий раунд</span></span>
            </button>`;
        }).join("");
    }

    function render() {
        const tournaments = storage.getTournaments();
        if (!tournaments.length) {
            activeId = null;
            elements.select.innerHTML = `<option value="">Нет сохранённых турниров</option>`;
            elements.select.disabled = true;
            elements.rename.disabled = true;
            elements.remove.disabled = true;
            elements.content.hidden = true;
            elements.empty.hidden = !elements.createPanel.hidden;
            return;
        }

        if (!tournaments.some((item) => item.id === activeId)) activeId = tournaments[0].id;
        const tournament = tournaments.find((item) => item.id === activeId);
        elements.select.disabled = false;
        elements.select.innerHTML = tournaments.map((item) =>
            `<option value="${escapeHTML(item.id)}" ${item.id === activeId ? "selected" : ""}>${escapeHTML(item.name)}</option>`
        ).join("");
        elements.rename.disabled = false;
        elements.remove.disabled = false;
        elements.empty.hidden = true;
        elements.content.hidden = false;
        elements.name.textContent = tournament.name;
        elements.subtitle.textContent = `${tournament.gameIds.length} участников · Состав зафиксирован`;
        renderParticipantList(tournament);
        renderHistory(tournament);
        renderStatistics(tournament);

        const hasActive = Boolean(tournament.activeAttempt);
        elements.status.textContent = hasActive ? "Есть незавершённая попытка" :
            tournament.attempts.length ? "Можно начать новое прохождение" : "Готов к началу";
        elements.choice.hidden = !hasActive || viewMode === "match";
        elements.ready.hidden = hasActive || tournament.attempts.length > 0;
        elements.arena.hidden = !hasActive || viewMode !== "match";
        elements.champion.hidden = hasActive || !tournament.attempts.length;

        if (hasActive && viewMode === "match") renderMatch(tournament);
        if (!hasActive && tournament.attempts.length) {
            renderChampion(tournament.attempts[tournament.attempts.length - 1]);
        }
    }

    function createTournament() {
        const name = elements.nameInput.value.trim();
        const gameIds = [...selectedGameIds];
        if (!name) {
            elements.createFeedback.textContent = "Укажи название турнира.";
            elements.createFeedback.classList.add("is-error");
            elements.nameInput.focus();
            return;
        }
        if (!isValidParticipantCount(gameIds.length)) {
            elements.createFeedback.textContent = "Для турнира нужно выбрать 2, 4, 8 или 16 игр.";
            elements.createFeedback.classList.add("is-error");
            return;
        }
        const result = storage.createTournament(name, gameIds);
        if (!result.success) {
            elements.createFeedback.textContent = result.error;
            elements.createFeedback.classList.add("is-error");
            return;
        }
        activeId = result.tournament.id;
        viewMode = "overview";
        elements.createPanel.hidden = true;
        showFeedback("Турнир создан. Состав участников зафиксирован.");
        render();
    }

    function startAttempt(replaceActive) {
        const result = storage.startTournamentAttempt(activeId, Boolean(replaceActive));
        if (!result.success) {
            showFeedback(result.error, true);
            return;
        }
        viewMode = "match";
        showFeedback(replaceActive ? "Предыдущая незавершённая попытка заменена новой." : "Турнир начался. Удачи!");
        render();
        elements.arena.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    elements.create.addEventListener("click", openCreatePanel);
    elements.createEmpty.addEventListener("click", openCreatePanel);
    elements.createClose.addEventListener("click", closeCreatePanel);
    elements.cancel.addEventListener("click", closeCreatePanel);
    elements.nameInput.addEventListener("input", renderPicker);
    elements.picker.addEventListener("change", (event) => {
        if (!event.target.matches('input[type="checkbox"]')) return;
        const gameId = event.target.value;
        if (event.target.checked) selectedGameIds.add(gameId);
        else selectedGameIds.delete(gameId);
        renderPicker();
    });
    elements.save.addEventListener("click", createTournament);

    elements.select.addEventListener("change", () => {
        activeId = elements.select.value;
        viewMode = "overview";
        showFeedback("");
        render();
    });
    elements.rename.addEventListener("click", () => {
        const tournament = getActiveTournament();
        if (!tournament) return;
        const name = window.prompt("Новое название турнира:", tournament.name);
        if (name === null) return;
        const result = storage.updateTournament(tournament.id, { name });
        if (!result.success) { showFeedback(result.error, true); return; }
        showFeedback("Название турнира сохранено.");
        render();
    });
    elements.remove.addEventListener("click", () => {
        const tournament = getActiveTournament();
        if (!tournament) return;
        const message = `Удалить турнир «${tournament.name}» вместе со всей историей и незавершённой попыткой? Это действие нельзя отменить.`;
        if (!window.confirm(message)) return;
        const result = storage.deleteTournament(tournament.id);
        if (!result.success) { showFeedback(result.error, true); return; }
        activeId = null;
        viewMode = "overview";
        showFeedback("Турнир и все его результаты удалены.");
        render();
    });

    elements.start.addEventListener("click", () => startAttempt(false));
    elements.resume.addEventListener("click", () => {
        viewMode = "match";
        showFeedback("Продолжаем сохранённую попытку.");
        render();
        elements.arena.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    elements.restart.addEventListener("click", () => startAttempt(true));
    elements.again.addEventListener("click", () => startAttempt(false));

    elements.matchOptions.addEventListener("click", (event) => {
        const button = event.target.closest("[data-winner-id]");
        if (!button) return;
        const gameId = button.dataset.winnerId;
        const result = storage.chooseTournamentWinner(activeId, gameId);
        if (!result.success) {
            showFeedback(result.error, true);
            return;
        }
        if (result.completed) {
            viewMode = "overview";
            showFeedback("Турнир завершён! Победитель добавлен в историю, статистика обновлена.");
        } else {
            showFeedback("Выбор сохранён.");
        }
        render();
        if (!result.completed) elements.arena.scrollIntoView({ behavior: "smooth", block: "start" });
        else elements.champion.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    const status = storage.getStorageStatus();
    if (!status.usable) showFeedback(status.error || "LocalStorage недоступен.", true);
    render();
})();
