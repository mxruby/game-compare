/**
 * GameCompare — единый модуль локального хранения.
 * Данные доступны только в текущем браузере и не синхронизируются между устройствами.
 */
(function () {
    "use strict";

    const STORAGE_KEY = "gameCompareData";
    const DATA_VERSION = 1;
    const SCORE_KEYS = [
        "aesthetic", "mechanics", "story",
        "technology", "music", "atmosphere"
    ];

    let lastError = null;
    let writeError = null;
    let writeAvailability = null; // null = ещё не проверялась фактической записью
    let storageState = "ok"; // ok | corrupt | unsupported | unavailable

    function createEmptyData() {
        return {
            version: DATA_VERSION,
            reviews: {},
            tierLists: [],
            tournaments: [],
            comparisons: []
        };
    }

    function isPlainObject(value) {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }

    function normalizeReview(review) {
        if (!isPlainObject(review) || !isPlainObject(review.scores)) return null;

        const scores = {};
        for (const key of SCORE_KEYS) {
            const value = Number(review.scores[key]);
            if (!Number.isInteger(value) || value < 1 || value > 10) return null;
            scores[key] = value;
        }

        const nickname = typeof review.review?.nickname === "string"
            ? review.review.nickname.trim().slice(0, 40) : "";
        const text = typeof review.review?.text === "string"
            ? review.review.text.trim().slice(0, 1000) : "";

        if (text.length < 20) return null;

        const recommendation = ["yes", "no", "maybe"].includes(review.review?.recommendation)
            ? review.review.recommendation : "maybe";
        const spoilers = Boolean(review.review?.spoilers);
        const calculatedOverall = Number(
            (SCORE_KEYS.reduce((sum, key) => sum + scores[key], 0) / SCORE_KEYS.length).toFixed(2)
        );

        return {
            id: typeof review.id === "string" && review.id
                ? review.id : `review-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            scores,
            overall: calculatedOverall,
            review: { nickname, text, recommendation, spoilers },
            createdAt: typeof review.createdAt === "string" ? review.createdAt : new Date().toISOString(),
            updatedAt: typeof review.updatedAt === "string" ? review.updatedAt : new Date().toISOString()
        };
    }

    function normalizeData(parsed) {
        if (!isPlainObject(parsed)) return createEmptyData();

        const normalized = createEmptyData();
        normalized.version = DATA_VERSION;

        if (isPlainObject(parsed.reviews)) {
            for (const [gameId, entries] of Object.entries(parsed.reviews)) {
                if (!Array.isArray(entries)) continue;
                normalized.reviews[gameId] = entries
                    .map(normalizeReview)
                    .filter(Boolean);
            }
        }

        // Будущие коллекции сохраняются без изменения их внутренней структуры.
        normalized.tierLists = Array.isArray(parsed.tierLists) ? parsed.tierLists : [];
        normalized.tournaments = Array.isArray(parsed.tournaments) ? parsed.tournaments : [];
        normalized.comparisons = Array.isArray(parsed.comparisons) ? parsed.comparisons : [];
        return normalized;
    }

    function readData() {
        let raw;
        try {
            raw = window.localStorage.getItem(STORAGE_KEY);
        } catch (error) {
            storageState = "unavailable";
            lastError = "Браузер не разрешил доступ к LocalStorage.";
            return createEmptyData();
        }

        if (raw === null) {
            storageState = "ok";
            lastError = null;
            return createEmptyData();
        }

        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch (error) {
            storageState = "corrupt";
            lastError = "Сохранённые данные повреждены. Исходная запись оставлена без изменений; сохранение временно заблокировано во избежание потери данных.";
            return createEmptyData();
        }

        if (!isPlainObject(parsed)) {
            storageState = "corrupt";
            lastError = "Формат сохранённых данных некорректен. Исходная запись оставлена без изменений; сохранение временно заблокировано.";
            return createEmptyData();
        }

        // Отсутствующее поле version трактуется как текущая версия для совместимости
        // с ранее сохранёнными данными. Более новые форматы нельзя нормализовать старым кодом.
        const storedVersion = parsed.version === undefined ? DATA_VERSION : parsed.version;
        if (!Number.isInteger(storedVersion) || storedVersion < 1) {
            storageState = "corrupt";
            lastError = "Версия сохранённых данных указана некорректно. Исходная запись оставлена без изменений; сохранение временно заблокировано.";
            return createEmptyData();
        }
        if (storedVersion > DATA_VERSION) {
            storageState = "unsupported";
            lastError = `Данные созданы более новой версией сайта (версия ${storedVersion}). Обновите сайт; сохранение заблокировано, чтобы не повредить данные.`;
            return createEmptyData();
        }

        storageState = "ok";
        lastError = null;
        return normalizeData(parsed);
    }

    function writeData(data) {
        // Никогда не заменяем повреждённые или недоступные данные пустой структурой.
        if (storageState !== "ok") return false;

        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            writeAvailability = true;
            writeError = null;
            lastError = null;
            return true;
        } catch (error) {
            writeAvailability = false;
            writeError = error && error.name === "QuotaExceededError"
                ? "В хранилище браузера недостаточно места."
                : "Браузер не разрешил запись в LocalStorage.";
            lastError = writeError;
            return false;
        }
    }

    function getAllReviews() {
        const data = readData();
        return Object.entries(data.reviews).flatMap(([gameId, reviews]) =>
            reviews.map((review) => ({ ...review, gameId }))
        );
    }

    function getReviews(gameId) {
        if (typeof gameId !== "string" || !gameId) return [];
        const data = readData();
        return (data.reviews[gameId] || []).map((review) => ({ ...review }));
    }

    function getReview(gameId, reviewId) {
        return getReviews(gameId).find((review) => review.id === reviewId) || null;
    }

    function validateInput(input) {
        if (!isPlainObject(input) || !isPlainObject(input.scores)) {
            return { error: "Укажите оценки по всем критериям." };
        }

        const scores = {};
        for (const key of SCORE_KEYS) {
            const value = Number(input.scores[key]);
            if (!Number.isInteger(value) || value < 1 || value > 10) {
                return { error: "Каждая оценка должна быть целым числом от 1 до 10." };
            }
            scores[key] = value;
        }

        const sourceReview = isPlainObject(input.review) ? input.review : {};
        const text = typeof sourceReview.text === "string" ? sourceReview.text.trim() : "";
        if (text.length < 20 || text.length > 1000) {
            return { error: "Текст отзыва должен содержать от 20 до 1000 символов." };
        }

        const recommendation = ["yes", "no", "maybe"].includes(sourceReview.recommendation)
            ? sourceReview.recommendation : "maybe";

        return {
            value: {
                scores,
                overall: Number((SCORE_KEYS.reduce((sum, key) => sum + scores[key], 0) / SCORE_KEYS.length).toFixed(2)),
                review: {
                    nickname: typeof sourceReview.nickname === "string"
                        ? sourceReview.nickname.trim().slice(0, 40) : "",
                    text,
                    recommendation,
                    spoilers: Boolean(sourceReview.spoilers)
                }
            }
        };
    }

    function createReview(gameId, input) {
        if (typeof gameId !== "string" || !gameId.trim()) {
            return { success: false, error: "Не указан идентификатор игры." };
        }

        const validation = validateInput(input);
        if (validation.error) return { success: false, error: validation.error };

        const data = readData();
        const now = new Date().toISOString();
        const review = {
            id: `review-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            ...validation.value,
            createdAt: now,
            updatedAt: now
        };

        if (!Array.isArray(data.reviews[gameId])) data.reviews[gameId] = [];
        data.reviews[gameId].push(review);

        if (!writeData(data)) return { success: false, error: lastError };
        return { success: true, review: { ...review } };
    }

    function updateReview(gameId, reviewId, input) {
        if (typeof gameId !== "string" || !gameId || typeof reviewId !== "string" || !reviewId) {
            return { success: false, error: "Не удалось определить отзыв для изменения." };
        }

        const validation = validateInput(input);
        if (validation.error) return { success: false, error: validation.error };

        const data = readData();
        const reviews = data.reviews[gameId] || [];
        const index = reviews.findIndex((review) => review.id === reviewId);

        if (index === -1) return { success: false, error: "Отзыв не найден." };

        reviews[index] = {
            ...reviews[index],
            ...validation.value,
            updatedAt: new Date().toISOString()
        };

        if (!writeData(data)) return { success: false, error: lastError };
        return { success: true, review: { ...reviews[index] } };
    }

    function deleteReview(gameId, reviewId) {
        const data = readData();
        const reviews = data.reviews[gameId] || [];
        const nextReviews = reviews.filter((review) => review.id !== reviewId);

        if (nextReviews.length === reviews.length) {
            return { success: false, error: "Отзыв не найден." };
        }

        if (nextReviews.length) data.reviews[gameId] = nextReviews;
        else delete data.reviews[gameId];

        if (!writeData(data)) return { success: false, error: lastError };
        return { success: true };
    }

    function getData() {
        return readData();
    }

    function getCollection(name) {
        const data = readData();
        return Array.isArray(data[name]) ? [...data[name]] : [];
    }


    /** Возвращает агрегированные оценки игры по всем сохранённым отзывам. */
    function getGameRatingSummary(gameId) {
        const reviews = getReviews(gameId);
        if (!reviews.length) {
            return { count: 0, overall: null, criteria: null };
        }

        const overall = reviews.reduce((sum, review) => sum + review.overall, 0) / reviews.length;
        const criteria = {};
        for (const key of SCORE_KEYS) {
            criteria[key] = reviews.reduce((sum, review) => sum + review.scores[key], 0) / reviews.length;
        }

        return {
            count: reviews.length,
            overall: Number(overall.toFixed(2)),
            criteria: Object.fromEntries(
                Object.entries(criteria).map(([key, value]) => [key, Number(value.toFixed(2))])
            )
        };
    }

    /** Текущая подборка хранится отдельной записью внутри уже предусмотренной коллекции comparisons. */
    function getCurrentComparison() {
        const data = readData();
        const current = data.comparisons.find((item) =>
            isPlainObject(item) && item.id === "current" && item.type === "current"
        );
        if (!current || !Array.isArray(current.gameIds)) return [];
        return [...new Set(current.gameIds.filter((id) => typeof id === "string"))].slice(0, 4);
    }

    function setCurrentComparison(gameIds) {
        if (!Array.isArray(gameIds)) return { success: false, error: "Некорректный список игр." };
        const uniqueIds = [...new Set(gameIds.filter((id) => typeof id === "string" && id.trim()))];
        if (uniqueIds.length > 4) {
            return { success: false, error: "В одном сравнении можно разместить не более четырёх игр." };
        }

        const data = readData();
        data.comparisons = data.comparisons.filter((item) =>
            !(isPlainObject(item) && item.id === "current" && item.type === "current")
        );
        if (uniqueIds.length) {
            data.comparisons.push({ id: "current", type: "current", gameIds: uniqueIds });
        }

        return writeData(data)
            ? { success: true, gameIds: uniqueIds }
            : { success: false, error: lastError || "Не удалось сохранить состав сравнения." };
    }

    // --- Конструктор тир-листов ---
    const TIER_KEYS = ["S", "A", "B", "C", "D", "F"];

    function cloneTierList(item) {
        return {
            id: item.id,
            name: item.name,
            tiers: Object.fromEntries(TIER_KEYS.map((key) => [key, [...item.tiers[key]]])),
            createdAt: item.createdAt,
            updatedAt: item.updatedAt
        };
    }

    function normalizeTierList(item) {
        if (!isPlainObject(item) || typeof item.id !== "string" || !item.id ||
            typeof item.name !== "string" || !isPlainObject(item.tiers)) return null;

        const knownGameIds = Array.isArray(window.GameCompareData?.GAMES)
            ? new Set(window.GameCompareData.GAMES.map((game) => game.id)) : null;
        const seen = new Set();
        const tiers = {};

        for (const key of TIER_KEYS) {
            const source = Array.isArray(item.tiers[key]) ? item.tiers[key] : [];
            tiers[key] = source.filter((gameId) => {
                if (typeof gameId !== "string" || !gameId || seen.has(gameId) ||
                    (knownGameIds && !knownGameIds.has(gameId))) return false;
                seen.add(gameId);
                return true;
            });
        }

        const now = new Date().toISOString();
        return {
            id: item.id,
            name: item.name.trim().slice(0, 60) || "Мой тир-лист",
            tiers,
            createdAt: typeof item.createdAt === "string" ? item.createdAt : now,
            updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : now
        };
    }

    function getTierLists() {
        const data = readData();
        return data.tierLists.map(normalizeTierList).filter(Boolean).map(cloneTierList);
    }

    function getTierList(id) {
        if (typeof id !== "string" || !id) return null;
        return getTierLists().find((item) => item.id === id) || null;
    }

    function createTierList(name) {
        const cleanName = typeof name === "string" ? name.trim().slice(0, 60) : "";
        if (!cleanName) return { success: false, error: "Укажите название тир-листа." };

        const data = readData();
        const now = new Date().toISOString();
        const item = {
            id: `tierlist-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            name: cleanName,
            tiers: Object.fromEntries(TIER_KEYS.map((key) => [key, []])),
            createdAt: now,
            updatedAt: now
        };
        data.tierLists.push(item);
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось сохранить тир-лист." };
        return { success: true, tierList: cloneTierList(item) };
    }

    function updateTierList(id, changes) {
        if (typeof id !== "string" || !id || !isPlainObject(changes)) {
            return { success: false, error: "Некорректные данные тир-листа." };
        }
        const data = readData();
        const index = data.tierLists.findIndex((item) => isPlainObject(item) && item.id === id);
        if (index === -1) return { success: false, error: "Тир-лист не найден." };

        const current = normalizeTierList(data.tierLists[index]);
        const nextName = changes.name === undefined ? current.name :
            (typeof changes.name === "string" ? changes.name.trim().slice(0, 60) : "");
        if (!nextName) return { success: false, error: "Название не может быть пустым." };

        const nextTiers = changes.tiers === undefined ? current.tiers : changes.tiers;
        if (!isPlainObject(nextTiers)) return { success: false, error: "Некорректная структура уровней." };

        const candidate = normalizeTierList({
            ...current,
            name: nextName,
            tiers: nextTiers,
            updatedAt: new Date().toISOString()
        });
        if (!candidate) return { success: false, error: "Не удалось проверить данные тир-листа." };
        data.tierLists[index] = candidate;
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось сохранить изменения." };
        return { success: true, tierList: cloneTierList(candidate) };
    }

    function deleteTierList(id) {
        if (typeof id !== "string" || !id) return { success: false, error: "Не указан тир-лист." };
        const data = readData();
        const next = data.tierLists.filter((item) => !(isPlainObject(item) && item.id === id));
        if (next.length === data.tierLists.length) return { success: false, error: "Тир-лист не найден." };
        data.tierLists = next;
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось удалить тир-лист." };
        return { success: true };
    }

    // --- Конструктор турниров ---
    function cloneTournamentAttempt(attempt) {
        return {
            id: attempt.id,
            status: attempt.status,
            startedAt: attempt.startedAt,
            completedAt: attempt.completedAt,
            gameIds: [...attempt.gameIds],
            rounds: attempt.rounds.map((round) => ({
                number: round.number,
                participantsCount: round.participantsCount,
                matches: round.matches.map((match) => ({
                    id: match.id,
                    gameIds: [...match.gameIds],
                    winnerId: match.winnerId,
                    selectedAt: match.selectedAt
                }))
            })),
            winnerId: attempt.winnerId
        };
    }

    function cloneTournament(tournament) {
        return {
            id: tournament.id,
            name: tournament.name,
            gameIds: [...tournament.gameIds],
            attempts: tournament.attempts.map(cloneTournamentAttempt),
            activeAttempt: tournament.activeAttempt
                ? cloneTournamentAttempt(tournament.activeAttempt) : null,
            createdAt: tournament.createdAt,
            updatedAt: tournament.updatedAt
        };
    }

    function getKnownGameIds() {
        return new Set(Array.isArray(window.GameCompareData?.GAMES)
            ? window.GameCompareData.GAMES.map((game) => game.id) : []);
    }

    function normalizeTournamentAttempt(source, expectedGameIds) {
        if (!isPlainObject(source) || typeof source.id !== "string" || !source.id ||
            !["inProgress", "completed"].includes(source.status) ||
            !Array.isArray(source.gameIds) || !Array.isArray(source.rounds)) return null;

        const knownIds = getKnownGameIds();
        const gameIds = [...new Set(source.gameIds.filter((id) =>
            typeof id === "string" && knownIds.has(id)))];
        if (gameIds.length !== source.gameIds.length || gameIds.length < 2 || gameIds.length > 16 ||
            (gameIds.length & (gameIds.length - 1)) !== 0) return null;
        if (expectedGameIds && (gameIds.length !== expectedGameIds.length ||
            expectedGameIds.some((id) => !gameIds.includes(id)))) return null;

        const rounds = [];
        let expectedParticipants = [...gameIds];
        for (let roundIndex = 0; roundIndex < source.rounds.length; roundIndex += 1) {
            const sourceRound = source.rounds[roundIndex];
            if (!isPlainObject(sourceRound) || !Array.isArray(sourceRound.matches) ||
                sourceRound.number !== roundIndex + 1 ||
                sourceRound.participantsCount !== expectedParticipants.length ||
                sourceRound.matches.length !== expectedParticipants.length / 2) return null;

            const seen = new Set();
            const winners = [];
            const matches = [];
            for (const sourceMatch of sourceRound.matches) {
                if (!isPlainObject(sourceMatch) || typeof sourceMatch.id !== "string" ||
                    !Array.isArray(sourceMatch.gameIds) || sourceMatch.gameIds.length !== 2) return null;
                const pair = sourceMatch.gameIds;
                if (pair[0] === pair[1] || !expectedParticipants.includes(pair[0]) ||
                    !expectedParticipants.includes(pair[1]) || seen.has(pair[0]) || seen.has(pair[1])) return null;
                seen.add(pair[0]);
                seen.add(pair[1]);
                const winnerId = sourceMatch.winnerId === null ? null : sourceMatch.winnerId;
                if (winnerId !== null && !pair.includes(winnerId)) return null;
                if (winnerId) winners.push(winnerId);
                matches.push({
                    id: sourceMatch.id,
                    gameIds: [...pair],
                    winnerId,
                    selectedAt: typeof sourceMatch.selectedAt === "string" ? sourceMatch.selectedAt : null
                });
            }
            if (seen.size !== expectedParticipants.length) return null;
            rounds.push({ number: roundIndex + 1, participantsCount: expectedParticipants.length, matches });

            const roundComplete = matches.every((match) => match.winnerId !== null);
            if (roundIndex < source.rounds.length - 1) {
                if (!roundComplete || winners.length !== expectedParticipants.length / 2) return null;
                expectedParticipants = winners;
            } else if (source.status === "completed") {
                if (!roundComplete || winners.length !== 1) return null;
            } else if (roundComplete && winners.length === 1) {
                // A completed final must be represented as a completed attempt.
                return null;
            }
        }

        if (!rounds.length || rounds[0].participantsCount !== gameIds.length) return null;
        const now = new Date().toISOString();
        const winnerId = typeof source.winnerId === "string" ? source.winnerId : null;
        if (source.status === "completed" && (!winnerId || !gameIds.includes(winnerId) ||
            !rounds[rounds.length - 1].matches.every((match) => match.winnerId !== null) ||
            rounds[rounds.length - 1].matches[0].winnerId !== winnerId)) return null;
        if (source.status === "inProgress" && winnerId !== null) return null;

        return {
            id: source.id,
            status: source.status,
            startedAt: typeof source.startedAt === "string" ? source.startedAt : now,
            completedAt: source.status === "completed" && typeof source.completedAt === "string"
                ? source.completedAt : null,
            gameIds,
            rounds,
            winnerId
        };
    }

    function normalizeTournament(source) {
        if (!isPlainObject(source) || typeof source.id !== "string" || !source.id ||
            typeof source.name !== "string" || !Array.isArray(source.gameIds)) return null;
        const knownIds = getKnownGameIds();
        const gameIds = [...new Set(source.gameIds.filter((id) =>
            typeof id === "string" && knownIds.has(id)))];
        if (gameIds.length !== source.gameIds.length || gameIds.length < 2 || gameIds.length > 16 ||
            (gameIds.length & (gameIds.length - 1)) !== 0) return null;

        const attempts = (Array.isArray(source.attempts) ? source.attempts : [])
            .map((attempt) => normalizeTournamentAttempt(attempt, gameIds))
            .filter((attempt) => attempt && attempt.status === "completed");
        const activeAttempt = source.activeAttempt
            ? normalizeTournamentAttempt(source.activeAttempt, gameIds) : null;
        const now = new Date().toISOString();
        return {
            id: source.id,
            name: source.name.trim().slice(0, 60) || "Мой турнир",
            gameIds,
            attempts,
            activeAttempt: activeAttempt && activeAttempt.status === "inProgress" ? activeAttempt : null,
            createdAt: typeof source.createdAt === "string" ? source.createdAt : now,
            updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : now
        };
    }

    function createTournamentRound(gameIds, number) {
        const matches = [];
        for (let index = 0; index < gameIds.length; index += 2) {
            matches.push({
                id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                gameIds: [gameIds[index], gameIds[index + 1]],
                winnerId: null,
                selectedAt: null
            });
        }
        return { number, participantsCount: gameIds.length, matches };
    }

    function shuffleIds(values) {
        const result = [...values];
        for (let index = result.length - 1; index > 0; index -= 1) {
            const target = Math.floor(Math.random() * (index + 1));
            [result[index], result[target]] = [result[target], result[index]];
        }
        return result;
    }

    function getTournaments() {
        const data = readData();
        return data.tournaments.map(normalizeTournament).filter(Boolean)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(cloneTournament);
    }

    function getTournament(id) {
        if (typeof id !== "string" || !id) return null;
        return getTournaments().find((item) => item.id === id) || null;
    }

    function createTournament(name, gameIds) {
        const cleanName = typeof name === "string" ? name.trim().slice(0, 60) : "";
        if (!cleanName) return { success: false, error: "Укажите название турнира." };
        if (!Array.isArray(gameIds)) return { success: false, error: "Выберите игры для турнира." };
        const uniqueIds = [...new Set(gameIds)];
        const knownIds = getKnownGameIds();
        if (uniqueIds.length !== gameIds.length || uniqueIds.some((id) => typeof id !== "string" || !knownIds.has(id))) {
            return { success: false, error: "Состав турнира содержит неизвестные или повторяющиеся игры." };
        }
        if (uniqueIds.length < 2 || uniqueIds.length > 16 || (uniqueIds.length & (uniqueIds.length - 1)) !== 0) {
            return { success: false, error: "В турнире должно быть 2, 4, 8 или 16 игр." };
        }

        const data = readData();
        const now = new Date().toISOString();
        const tournament = {
            id: `tournament-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            name: cleanName,
            gameIds: uniqueIds,
            attempts: [],
            activeAttempt: null,
            createdAt: now,
            updatedAt: now
        };
        data.tournaments.push(tournament);
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось сохранить турнир." };
        return { success: true, tournament: cloneTournament(tournament) };
    }

    function updateTournament(id, changes) {
        if (typeof id !== "string" || !id || !isPlainObject(changes)) {
            return { success: false, error: "Некорректные данные турнира." };
        }
        if (changes.gameIds !== undefined) {
            return { success: false, error: "Состав участников турнира нельзя изменить после создания." };
        }
        const data = readData();
        const index = data.tournaments.findIndex((item) => isPlainObject(item) && item.id === id);
        if (index === -1) return { success: false, error: "Турнир не найден." };
        const current = normalizeTournament(data.tournaments[index]);
        if (!current) return { success: false, error: "Данные турнира повреждены." };
        const nextName = changes.name === undefined ? current.name :
            (typeof changes.name === "string" ? changes.name.trim().slice(0, 60) : "");
        if (!nextName) return { success: false, error: "Название турнира не может быть пустым." };
        const candidate = { ...current, name: nextName, updatedAt: new Date().toISOString() };
        data.tournaments[index] = candidate;
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось сохранить изменения." };
        return { success: true, tournament: cloneTournament(candidate) };
    }

    function deleteTournament(id) {
        if (typeof id !== "string" || !id) return { success: false, error: "Не указан турнир." };
        const data = readData();
        const next = data.tournaments.filter((item) => !(isPlainObject(item) && item.id === id));
        if (next.length === data.tournaments.length) return { success: false, error: "Турнир не найден." };
        data.tournaments = next;
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось удалить турнир." };
        return { success: true };
    }

    function startTournamentAttempt(id, replaceActive) {
        if (typeof id !== "string" || !id) return { success: false, error: "Не указан турнир." };
        const data = readData();
        const index = data.tournaments.findIndex((item) => isPlainObject(item) && item.id === id);
        if (index === -1) return { success: false, error: "Турнир не найден." };
        const tournament = normalizeTournament(data.tournaments[index]);
        if (!tournament) return { success: false, error: "Данные турнира повреждены." };
        if (tournament.activeAttempt && replaceActive !== true) {
            return { success: false, error: "У турнира уже есть незавершённая попытка." };
        }
        const now = new Date().toISOString();
        const attempt = {
            id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            status: "inProgress",
            startedAt: now,
            completedAt: null,
            gameIds: [...tournament.gameIds],
            rounds: [createTournamentRound(shuffleIds(tournament.gameIds), 1)],
            winnerId: null
        };
        tournament.activeAttempt = attempt;
        tournament.updatedAt = now;
        data.tournaments[index] = tournament;
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось начать турнир." };
        return { success: true, tournament: cloneTournament(tournament), attempt: cloneTournamentAttempt(attempt) };
    }

    function discardActiveTournamentAttempt(id) {
        if (typeof id !== "string" || !id) return { success: false, error: "Не указан турнир." };
        const data = readData();
        const index = data.tournaments.findIndex((item) => isPlainObject(item) && item.id === id);
        if (index === -1) return { success: false, error: "Турнир не найден." };
        const tournament = normalizeTournament(data.tournaments[index]);
        if (!tournament || !tournament.activeAttempt) {
            return { success: false, error: "Незавершённая попытка не найдена." };
        }
        tournament.activeAttempt = null;
        tournament.updatedAt = new Date().toISOString();
        data.tournaments[index] = tournament;
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось отменить попытку." };
        return { success: true, tournament: cloneTournament(tournament) };
    }

    function chooseTournamentWinner(tournamentId, gameId) {
        if (typeof tournamentId !== "string" || !tournamentId || typeof gameId !== "string" || !gameId) {
            return { success: false, error: "Не удалось определить турнир или выбранную игру." };
        }
        const data = readData();
        const index = data.tournaments.findIndex((item) => isPlainObject(item) && item.id === tournamentId);
        if (index === -1) return { success: false, error: "Турнир не найден." };
        const tournament = normalizeTournament(data.tournaments[index]);
        if (!tournament || !tournament.activeAttempt) return { success: false, error: "Нет незавершённой попытки." };
        const attempt = tournament.activeAttempt;
        const currentRound = attempt.rounds[attempt.rounds.length - 1];
        const match = currentRound.matches.find((item) => item.winnerId === null);
        if (!match) return { success: false, error: "В текущем раунде не осталось матчей." };
        if (!match.gameIds.includes(gameId)) return { success: false, error: "Выбранная игра не участвует в текущем матче." };

        match.winnerId = gameId;
        match.selectedAt = new Date().toISOString();
        const roundComplete = currentRound.matches.every((item) => item.winnerId !== null);
        let completed = false;
        if (roundComplete) {
            const winners = currentRound.matches.map((item) => item.winnerId);
            if (winners.length === 1) {
                attempt.status = "completed";
                attempt.winnerId = winners[0];
                attempt.completedAt = new Date().toISOString();
                tournament.attempts.push(attempt);
                tournament.activeAttempt = null;
                completed = true;
            } else {
                attempt.rounds.push(createTournamentRound(shuffleIds(winners), attempt.rounds.length + 1));
            }
        }
        tournament.updatedAt = new Date().toISOString();
        data.tournaments[index] = tournament;
        if (!writeData(data)) return { success: false, error: lastError || "Не удалось сохранить выбор победителя." };
        return {
            success: true,
            completed,
            winnerId: completed ? attempt.winnerId : null,
            tournament: cloneTournament(tournament),
            attempt: completed ? cloneTournamentAttempt(attempt) : cloneTournamentAttempt(tournament.activeAttempt)
        };
    }

    function getTournamentAttempts(id) {
        const tournament = getTournament(id);
        return tournament ? tournament.attempts.map(cloneTournamentAttempt) : [];
    }

    function getTournamentStatistics(id) {
        const tournament = getTournament(id);
        if (!tournament || !tournament.attempts.length) return [];
        const games = Array.isArray(window.GameCompareData?.GAMES) ? window.GameCompareData.GAMES : [];
        const stats = new Map(tournament.gameIds.map((gameId) => [gameId, {
            gameId,
            title: games.find((game) => game.id === gameId)?.title || gameId,
            wins: 0,
            runnerUps: 0,
            totalPlace: 0,
            averagePlace: null
        }]));

        for (const attempt of tournament.attempts) {
            for (const round of attempt.rounds) {
                const loserPlace = (3 * round.participantsCount + 2) / 4;
                for (const match of round.matches) {
                    const loserId = match.gameIds.find((gameId) => gameId !== match.winnerId);
                    if (loserId && stats.has(loserId)) {
                        stats.get(loserId).totalPlace += loserPlace;
                        if (round.participantsCount === 2) stats.get(loserId).runnerUps += 1;
                    }
                }
            }
            if (stats.has(attempt.winnerId)) {
                stats.get(attempt.winnerId).totalPlace += 1;
                stats.get(attempt.winnerId).wins += 1;
            }
        }

        return [...stats.values()].map((item) => ({
            ...item,
            averagePlace: Number((item.totalPlace / tournament.attempts.length).toFixed(2))
        })).sort((a, b) => a.averagePlace - b.averagePlace || b.wins - a.wins ||
            b.runnerUps - a.runnerUps || a.title.localeCompare(b.title, "ru"));
    }

    function getStorageStatus() {
        // Читаем текущую запись, чтобы статус учитывал повреждённый или новый формат.
        readData();
        return {
            available: storageState !== "unavailable",
            usable: storageState === "ok",
            writable: storageState === "ok" ? writeAvailability : false,
            writeTested: writeAvailability !== null,
            corrupted: storageState === "corrupt",
            unsupported: storageState === "unsupported",
            error: lastError || writeError
        };
    }

    window.GameCompareStorage = {
        STORAGE_KEY,
        SCORE_KEYS: [...SCORE_KEYS],
        getData,
        getCollection,
        getGameRatingSummary,
        getCurrentComparison,
        setCurrentComparison,
        getTierLists,
        getTierList,
        createTierList,
        updateTierList,
        deleteTierList,
        getTournaments,
        getTournament,
        createTournament,
        updateTournament,
        deleteTournament,
        startTournamentAttempt,
        discardActiveTournamentAttempt,
        chooseTournamentWinner,
        getTournamentAttempts,
        getTournamentStatistics,
        getAllReviews,
        getReviews,
        getReview,
        createReview,
        updateReview,
        deleteReview,
        getStorageStatus
    };
})();
