/** GameCompare — конструктор тир-листов. */
(function () {
    "use strict";

    const dataSource = window.GameCompareData;
    const storage = window.GameCompareStorage;
    if (!dataSource || !Array.isArray(dataSource.GAMES) || !storage) return;

    const GAMES = dataSource.GAMES;
    const TIERS = [
        { key: "S", name: "Лучшие из лучших", color: "#F5C542" },
        { key: "A", name: "Отличные игры", color: "#55C878" },
        { key: "B", name: "Хорошие игры", color: "#58A6E7" },
        { key: "C", name: "Средние игры", color: "#A78BFA" },
        { key: "D", name: "Игры ниже среднего", color: "#F29B45" },
        { key: "F", name: "Не понравились", color: "#E45B61" }
    ];

    const elements = {
        select: document.getElementById("tierlist-select"),
        create: document.getElementById("tierlist-create"),
        remove: document.getElementById("tierlist-delete"),
        name: document.getElementById("current-tierlist-name"),
        rename: document.getElementById("tierlist-rename"),
        rows: document.getElementById("tier-rows"),
        pool: document.getElementById("unassigned-games"),
        count: document.getElementById("unassigned-count"),
        progress: document.getElementById("tierlist-progress"),
        feedback: document.getElementById("tierlist-feedback")
    };

    let activeId = null;
    let draggedGameId = null;
    let feedbackTimer = null;
    let isRenaming = false;

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, (char) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[char]);
    }

    function showFeedback(message, isError) {
        elements.feedback.textContent = message || "";
        elements.feedback.classList.toggle("is-error", Boolean(isError));
        window.clearTimeout(feedbackTimer);
        if (message) feedbackTimer = window.setTimeout(() => { elements.feedback.textContent = ""; }, 4000);
    }

    function getActiveList() {
        return activeId ? storage.getTierList(activeId) : null;
    }

    function getAssignedIds(list) {
        return new Set(TIERS.flatMap((tier) => list.tiers[tier.key] || []));
    }

    function createGameCard(game, currentTier) {
        const cover = game.cover || "";
        const options = ["<option value=\"\">Переместить…</option>"]
            .concat(TIERS.map((tier) => `<option value="${tier.key}" ${tier.key === currentTier ? "selected" : ""}>${tier.key} — ${tier.name}</option>`))
            .concat([`<option value="unassigned" ${currentTier === "unassigned" ? "selected" : ""}>Нераспределённые</option>`]);
        return `<article class="tier-game" draggable="true" data-game-id="${escapeHTML(game.id)}" aria-grabbed="false">
            <img class="tier-game__cover" src="${escapeHTML(cover)}" alt="Обложка игры ${escapeHTML(game.title)}" loading="lazy" onerror="this.hidden=true">
            <div class="tier-game__details"><span class="tier-game__title">${escapeHTML(game.title)}</span>
                <button class="tier-game__move" type="button" aria-label="Переместить игру ${escapeHTML(game.title)}">Переместить</button>
                <select class="tier-move-select" aria-label="Выбрать уровень для игры ${escapeHTML(game.title)}" hidden>${options.join("")}</select>
            </div></article>`;
    }

    function render() {
        const status = storage.getStorageStatus();
        if (!status.usable) {
            activeId = null;
            showFeedback(status.error || "Хранилище недоступно. Создание и изменение тир-листов временно отключено.", true);
            return;
        }

        const lists = storage.getTierLists();
        if (!lists.length) {
            activeId = null;
            const created = storage.createTierList("Мой тир-лист");
            if (!created.success) {
                showFeedback(created.error, true);
                return;
            }
            activeId = created.tierList.id;
            render();
            return;
        }
        if (!lists.some((item) => item.id === activeId)) activeId = lists[0].id;
        const list = lists.find((item) => item.id === activeId);

        elements.select.innerHTML = lists.map((item) =>
            `<option value="${escapeHTML(item.id)}" ${item.id === activeId ? "selected" : ""}>${escapeHTML(item.name)}</option>`
        ).join("");
        elements.remove.disabled = lists.length === 0;
        elements.name.textContent = list.name;

        const assigned = getAssignedIds(list);
        let assignedCount = 0;
        elements.rows.innerHTML = TIERS.map((tier) => {
            const games = (list.tiers[tier.key] || []).map((id) => GAMES.find((game) => game.id === id)).filter(Boolean);
            assignedCount += games.length;
            return `<section class="tier-row" aria-label="Уровень ${tier.key}: ${tier.name}">
                <div class="tier-row__label" style="--tier-color:${tier.color}"><span class="tier-row__letter">${tier.key}</span><span class="tier-row__name">${tier.name}</span></div>
                <div class="tier-row__drop" data-drop-zone="${tier.key}" aria-label="Перетащите игры на уровень ${tier.key}">
                    ${games.length ? games.map((game) => createGameCard(game, tier.key)).join("") : `<span class="tier-row__empty">Перетащи сюда игры</span>`}
                </div></section>`;
        }).join("");

        const unassigned = GAMES.filter((game) => !assigned.has(game.id));
        elements.pool.innerHTML = unassigned.map((game) => createGameCard(game, "unassigned")).join("");
        elements.count.textContent = String(unassigned.length);
        elements.progress.textContent = `${assignedCount} из ${GAMES.length} распределено`;
    }

    function moveGame(gameId, targetTier) {
        const list = getActiveList();
        if (!list || !GAMES.some((game) => game.id === gameId)) return;
        if (targetTier !== "unassigned" && !TIERS.some((tier) => tier.key === targetTier)) return;
        const tiers = Object.fromEntries(TIERS.map((tier) => [tier.key,
            (list.tiers[tier.key] || []).filter((id) => id !== gameId)
        ]));
        if (targetTier !== "unassigned") tiers[targetTier].push(gameId);
        const result = storage.updateTierList(list.id, { tiers });
        if (!result.success) {
            showFeedback(result.error, true);
            return;
        }
        render();
        showFeedback(targetTier === "unassigned" ? "Игра возвращена в нераспределённые." : `Игра перемещена в уровень ${targetTier}.`);
    }

    function renameActiveList() {
        if (isRenaming) return;
        const list = getActiveList();
        if (!list) return;
        isRenaming = true;
        elements.name.contentEditable = "true";
        elements.name.setAttribute("role", "textbox");
        elements.name.setAttribute("aria-label", "Новое название тир-листа");
        elements.name.focus();
        const selection = window.getSelection();
        if (selection) {
            const range = document.createRange();
            range.selectNodeContents(elements.name);
            selection.removeAllRanges();
            selection.addRange(range);
        }
        let finished = false;
        function finish(save) {
            if (finished) return;
            finished = true;
            isRenaming = false;
            elements.name.contentEditable = "false";
            elements.name.removeAttribute("role");
            elements.name.removeAttribute("aria-label");
            if (save) {
                const result = storage.updateTierList(list.id, { name: elements.name.textContent });
                if (!result.success) {
                    elements.name.textContent = list.name;
                    showFeedback(result.error, true);
                } else {
                    showFeedback("Название тир-листа сохранено.");
                }
            } else {
                elements.name.textContent = list.name;
            }
            render();
        }
        elements.name.onkeydown = (event) => {
            if (event.key === "Enter") { event.preventDefault(); elements.name.blur(); }
            if (event.key === "Escape") { event.preventDefault(); finish(false); }
        };
        elements.name.onblur = () => finish(true);
    }

    elements.select.addEventListener("change", () => { activeId = elements.select.value; render(); });
    elements.create.addEventListener("click", () => {
        const name = window.prompt("Название нового тир-листа:", `Мой тир-лист ${storage.getTierLists().length + 1}`);
        if (name === null) return;
        const result = storage.createTierList(name);
        if (!result.success) { showFeedback(result.error, true); return; }
        activeId = result.tierList.id;
        render();
        showFeedback("Новый тир-лист создан.");
    });
    elements.remove.addEventListener("click", () => {
        const list = getActiveList();
        if (!list) return;
        if (!window.confirm(`Удалить тир-лист «${list.name}»? Это действие нельзя отменить.`)) return;
        const result = storage.deleteTierList(list.id);
        if (!result.success) { showFeedback(result.error, true); return; }
        activeId = null;
        render();
        showFeedback("Тир-лист удалён.");
    });
    elements.rename.addEventListener("click", renameActiveList);
    elements.name.addEventListener("click", renameActiveList);
    elements.name.addEventListener("keydown", (event) => {
        if (!isRenaming && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            renameActiveList();
        }
    });

    document.addEventListener("click", (event) => {
        const moveButton = event.target.closest(".tier-game__move");
        if (moveButton) {
            const card = moveButton.closest(".tier-game");
            const select = card.querySelector(".tier-move-select");
            select.hidden = !select.hidden;
            if (!select.hidden) select.focus();
            return;
        }
        if (event.target.matches(".tier-move-select")) return;
    });
    document.addEventListener("change", (event) => {
        if (!event.target.matches(".tier-move-select")) return;
        const gameId = event.target.closest(".tier-game").dataset.gameId;
        if (event.target.value) moveGame(gameId, event.target.value);
    });

    document.addEventListener("dragstart", (event) => {
        const card = event.target.closest(".tier-game");
        if (!card) return;
        draggedGameId = card.dataset.gameId;
        card.setAttribute("aria-grabbed", "true");
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", draggedGameId);
    });
    document.addEventListener("dragover", (event) => {
        const zone = event.target.closest("[data-drop-zone]");
        if (!zone) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        zone.classList.add("is-over");
    });
    document.addEventListener("dragleave", (event) => {
        const zone = event.target.closest("[data-drop-zone]");
        if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("is-over");
    });
    document.addEventListener("drop", (event) => {
        const zone = event.target.closest("[data-drop-zone]");
        if (!zone) return;
        event.preventDefault();
        zone.classList.remove("is-over");
        const gameId = event.dataTransfer.getData("text/plain") || draggedGameId;
        if (gameId) moveGame(gameId, zone.dataset.dropZone);
    });
    document.addEventListener("dragend", (event) => {
        const card = event.target.closest(".tier-game");
        if (card) card.setAttribute("aria-grabbed", "false");
        document.querySelectorAll(".is-over").forEach((zone) => zone.classList.remove("is-over"));
        draggedGameId = null;
    });

    render();
})();
