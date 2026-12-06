/** Динамический каталог: поиск, фильтры, сортировка и локальные рейтинги. */
(function () {
    "use strict";

    const { GAMES, GENRE_LABELS, PLATFORM_LABELS } = window.GameCompareData;
    const storage = window.GameCompareStorage;
    const filterForm = document.querySelector("#catalog-filter");
    const searchInput = document.querySelector("#game-search");
    const genreSelect = document.querySelector("#genre");
    const yearSelect = document.querySelector("#year");
    const ratingSelect = document.querySelector("#rating");
    const sortSelect = document.querySelector("#sort");
    const catalogGrid = document.querySelector("#catalog-grid");
    const resultsCount = document.querySelector("#results-count");
    const totalGames = GAMES.length;

    if (!filterForm || !searchInput || !genreSelect || !yearSelect || !ratingSelect || !sortSelect || !catalogGrid || !resultsCount) {
        throw new Error("Не найдены необходимые элементы каталога. Проверьте catalog.html.");
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
    }

    function getGameCountLabel(count) {
        const remainder100 = count % 100;
        const remainder10 = count % 10;
        let noun = "игр";
        if (remainder100 < 11 || remainder100 > 14) {
            if (remainder10 === 1) noun = "игра";
            else if (remainder10 >= 2 && remainder10 <= 4) noun = "игры";
        }
        return `${count} из ${totalGames} ${noun}`;
    }

    function getGenreLabel(genreId) {
        return GENRE_LABELS[genreId] || genreId;
    }

    function populateGenreOptions() {
        const genreIds = [...new Set(GAMES.flatMap((game) => game.genres))]
            .sort((a, b) => getGenreLabel(a).localeCompare(getGenreLabel(b), "ru"));
        genreSelect.innerHTML = [
            '<option value="">Любой жанр</option>',
            ...genreIds.map((id) => `<option value="${escapeHTML(id)}">${escapeHTML(getGenreLabel(id))}</option>`)
        ].join("");
    }

    function getSelectedPlatforms() {
        return [...filterForm.querySelectorAll('input[name="platform"]:checked')]
            .map((checkbox) => checkbox.value);
    }

    function matchesYearPeriod(gameYear, selectedPeriod) {
        if (!selectedPeriod) return true;
        switch (selectedPeriod) {
            case "2020": return gameYear >= 2020;
            case "2015": return gameYear >= 2015 && gameYear <= 2019;
            case "2010": return gameYear >= 2010 && gameYear <= 2014;
            case "2000": return gameYear < 2010;
            default: return true;
        }
    }

    function getRatingMap() {
        const result = new Map();
        GAMES.forEach((game) => {
            const summary = storage ? storage.getGameRatingSummary(game.id) : { count: 0, overall: null };
            if (summary.count > 0) result.set(game.id, summary.overall);
        });
        return result;
    }

    function sortGames(games, sortMode, ratingMap) {
        const sorted = [...games];
        if (sortMode === "year") {
            sorted.sort((a, b) => b.releaseYear - a.releaseYear || a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
        } else if (sortMode === "rating-desc" || sortMode === "rating-asc") {
            sorted.sort((a, b) => {
                const ratingA = ratingMap.has(a.id) ? ratingMap.get(a.id) : null;
                const ratingB = ratingMap.has(b.id) ? ratingMap.get(b.id) : null;
                // Игры без отзывов всегда остаются в конце независимо от направления сортировки.
                if (ratingA === null && ratingB === null) return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
                if (ratingA === null) return 1;
                if (ratingB === null) return -1;
                return (sortMode === "rating-desc" ? ratingB - ratingA : ratingA - ratingB) || a.title.localeCompare(b.title, "en", { sensitivity: "base" });
            });
        } else {
            sorted.sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
        }
        return sorted;
    }

    function getFilteredGames(ratingMap) {
        const searchTerm = searchInput.value.trim().toLocaleLowerCase("ru");
        const selectedGenre = genreSelect.value;
        const selectedYear = yearSelect.value;
        const selectedRating = ratingSelect.value ? Number(ratingSelect.value) : null;
        const selectedPlatforms = getSelectedPlatforms();

        const filtered = GAMES.filter((game) => {
            const matchesSearch = !searchTerm || game.title.toLocaleLowerCase("ru").includes(searchTerm);
            const matchesGenre = !selectedGenre || game.genres.includes(selectedGenre);
            const matchesYear = matchesYearPeriod(game.releaseYear, selectedYear);
            const matchesPlatforms = selectedPlatforms.length === 0 || selectedPlatforms.some((platform) => game.platforms.includes(platform));
            const average = ratingMap.has(game.id) ? ratingMap.get(game.id) : null;
            const matchesRating = selectedRating === null || (average !== null && average >= selectedRating);
            return matchesSearch && matchesGenre && matchesYear && matchesPlatforms && matchesRating;
        });

        return sortGames(filtered, sortSelect.value, ratingMap);
    }

    function createGameCard(game, ratingMap) {
        const gameUrl = `game.html?id=${encodeURIComponent(game.id)}`;
        const genreNames = game.genres.map(getGenreLabel).join(" · ");
        const platformNames = game.platforms.map((platform) => PLATFORM_LABELS[platform] || platform).join(", ");
        const average = ratingMap.has(game.id) ? ratingMap.get(game.id) : null;
        const ratingText = average === null ? "Нет оценки" : `${average.toFixed(2)} / 10`;

        return `
            <article class="catalog-card">
                <a class="catalog-card__image" href="${gameUrl}" aria-label="Открыть страницу игры ${escapeHTML(game.title)}">
                    <img src="${escapeHTML(game.cover)}" alt="Обложка игры ${escapeHTML(game.title)}" loading="lazy" width="720" height="450">
                    <span class="catalog-card__rating">${ratingText}</span>
                </a>
                <div class="catalog-card__body">
                    <p class="catalog-card__genre">${escapeHTML(genreNames)}</p>
                    <h3><a href="${gameUrl}">${escapeHTML(game.title)}</a></h3>
                    <p class="catalog-card__description">${escapeHTML(game.description)}</p>
                    <div class="catalog-card__meta"><span>${game.releaseYear}</span><span>${escapeHTML(game.developer)}</span></div>
                    <span class="visually-hidden">Платформы: ${escapeHTML(platformNames)}</span>
                </div>
            </article>`;
    }

    function renderCatalog() {
        const ratingMap = getRatingMap();
        const games = getFilteredGames(ratingMap);
        resultsCount.textContent = getGameCountLabel(games.length);
        if (!games.length) {
            catalogGrid.innerHTML = '<p class="catalog-empty">По заданным параметрам игры не найдены. Попробуйте изменить фильтры.</p>';
            return;
        }
        catalogGrid.innerHTML = games.map((game) => createGameCard(game, ratingMap)).join("");
    }

    catalogGrid.addEventListener("error", (event) => {
        const image = event.target;
        if (!(image instanceof HTMLImageElement) || !image.matches(".catalog-card__image img")) return;
        image.parentElement.classList.add("catalog-card__image--placeholder");
        image.remove();
    }, true);

    filterForm.addEventListener("submit", (event) => {
        event.preventDefault();
        renderCatalog();
    });

    filterForm.addEventListener("reset", () => requestAnimationFrame(renderCatalog));

    populateGenreOptions();
    renderCatalog();
})();
