(function () {
    const countElement = document.getElementById("games-count");
    const games = window.GameCompareData && window.GameCompareData.GAMES;

    if (!countElement || !Array.isArray(games)) {
        return;
    }

    const count = games.length;
    countElement.textContent = count;

    const badge = countElement.closest(".hero-badge");
    if (badge) {
        badge.setAttribute("aria-label", `В каталоге ${count} игр`);
    }
})();