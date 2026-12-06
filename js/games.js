/**
 * GameCompare — единый справочник игр.
 *
 * Важно:
 * - пользовательские оценки здесь не хранятся;
 * - releaseYear — год полноценного коммерческого релиза;
 * - platforms содержит только идентификаторы из PLATFORM_LABELS;
 * - nintendo-switch обозначает семейство Nintendo Switch, включая Switch 2.
 */

window.GameCompareData = {
    PLATFORM_LABELS: {
        pc: "PC",
        playstation: "PlayStation",
        xbox: "Xbox",
        "nintendo-switch": "Nintendo Switch"
    },

    GENRE_LABELS: {
        action: "Экшен",
        adventure: "Приключение",
        rpg: "RPG",
        puzzle: "Головоломка",
        sandbox: "Песочница",
        exploration: "Исследование",
        metroidvania: "Метроидвания",
        survival: "Выживание",
        strategy: "Стратегия",
        simulation: "Симулятор",
        narrative: "Повествовательная",
        "open-world": "Открытый мир",
        platformer: "Платформер",
        thriller: "Триллер"
    },

    GAMES: [
        {
            id: "outer-wilds",
            title: "Outer Wilds",
            description: "Исследовательское приключение о тайнах небольшой звёздной системы и временной петле.",
            fullDescription: "Игрок исследует небольшую звёздную систему, постепенно раскрывая её тайны и историю исчезнувшей цивилизации. Мир развивается в рамках временной петли, а продвижение строится на наблюдении, исследовании и полученных знаниях.",
            genres: ["adventure", "exploration", "puzzle"],
            developer: "Mobius Digital",
            publisher: "Annapurna Interactive",
            releaseYear: 2019,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/outer-wilds.png"
        },
        {
            id: "the-witcher-3",
            title: "The Witcher 3: Wild Hunt",
            description: "Ролевая игра с открытым миром о ведьмаке Геральте и поисках Цири.",
            fullDescription: "Геральт из Ривии отправляется на поиски Цири, оказавшейся в центре событий, связанных с Дикой Охотой. Игрок исследует большой фэнтезийный мир, выполняет задания, принимает решения и сражается с чудовищами.",
            genres: ["rpg", "action", "open-world", "adventure"],
            developer: "CD PROJEKT RED",
            publisher: "CD PROJEKT RED",
            releaseYear: 2015,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/the-witcher-3.jpg"
        },
        {
            id: "the-witcher",
            title: "The Witcher",
            description: "Ролевая игра о Геральте из Ривии, основанная на фэнтезийной вселенной Ведьмака.",
            fullDescription: "Геральт возвращается в Каэр Морхен, потеряв память и оказавшись втянутым в конфликт вокруг украденных секретов ведьмаков. Игра сочетает ролевую систему, исследование локаций, диалоги и сражения.",
            genres: ["rpg", "action", "adventure"],
            developer: "CD Projekt Red Studio",
            publisher: "Atari / CD Projekt",
            releaseYear: 2007,
            platforms: ["pc"],
            cover: "assets/covers/the-witcher.jpg"
        },
        {
            id: "minecraft",
            title: "Minecraft",
            description: "Песочница с процедурно генерируемым миром, строительством и выживанием.",
            fullDescription: "Игрок исследует процедурно генерируемый мир, добывает ресурсы, создаёт предметы и строит сооружения. В зависимости от выбранного режима можно сосредоточиться на свободном строительстве, исследовании или выживании.",
            genres: ["sandbox", "survival", "exploration", "simulation"],
            developer: "Mojang Studios",
            publisher: "Mojang Studios",
            releaseYear: 2011,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/minecraft.jpg"
        },
        {
            id: "the-talos-principle",
            title: "The Talos Principle",
            description: "Философская головоломка от первого лица в мире древних руин и технологий.",
            fullDescription: "Игрок оказывается в загадочном мире, где древние сооружения соседствуют с высокими технологиями. Решая пространственные головоломки, он постепенно сталкивается с вопросами сознания, личности и предназначения.",
            genres: ["puzzle", "adventure", "exploration"],
            developer: "Croteam",
            publisher: "Devolver Digital",
            releaseYear: 2014,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/the-talos-principle.jpg"
        },
        {
            id: "the-talos-principle-2",
            title: "The Talos Principle 2",
            description: "Продолжение философской головоломки с новыми испытаниями и масштабными локациями.",
            fullDescription: "В мире, где биологическое человечество исчезло, а его наследие продолжает жить в созданных им существах, игрок исследует загадочный мегаполис и окружающие его территории. Решение сложных головоломок переплетается с размышлениями о будущем разума и цивилизации.",
            genres: ["puzzle", "adventure", "exploration"],
            developer: "Croteam",
            publisher: "Devolver Digital",
            releaseYear: 2023,
            platforms: ["pc", "playstation", "xbox"],
            cover: "assets/covers/the-talos-principle-2.jpg"
        },
        {
            id: "hollow-knight",
            title: "Hollow Knight",
            description: "Двумерная метроидвания о путешествии по руинам подземного королевства насекомых.",
            fullDescription: "Игрок исследует взаимосвязанные области павшего королевства Халлоунест, сражается с противниками и открывает новые способности. Постепенно карта расширяется, а найденные персонажи и места раскрывают историю мира.",
            genres: ["metroidvania", "action", "adventure", "platformer"],
            developer: "Team Cherry",
            publisher: "Team Cherry",
            releaseYear: 2017,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/hollow-knight.jpg"
        },
        {
            id: "hollow-knight-silksong",
            title: "Hollow Knight: Silksong",
            description: "Продолжение Hollow Knight, в котором главная героиня исследует новое королевство.",
            fullDescription: "Игрок управляет Хорнет и отправляется в путешествие по незнакомому королевству, населённому новыми противниками и персонажами. Игра развивает исследование взаимосвязанных локаций, платформенные испытания и динамичные сражения первой части.",
            genres: ["metroidvania", "action", "adventure", "platformer"],
            developer: "Team Cherry",
            publisher: "Team Cherry",
            releaseYear: 2025,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/hollow-knight-silksong.jpg"
        },
        {
            id: "portal-2",
            title: "Portal 2",
            description: "Головоломка от первого лица, основанная на использовании портальной пушки.",
            fullDescription: "Продолжая исследовать научный комплекс Aperture Science, игрок решает пространственные задачи с помощью устройства, создающего связанные порталы. Кампания также включает совместный режим для двух игроков с отдельными испытаниями.",
            genres: ["puzzle", "platformer", "adventure"],
            developer: "Valve",
            publisher: "Valve",
            releaseYear: 2011,
            platforms: ["pc", "playstation", "xbox"],
            cover: "assets/covers/portal-2.jpg"
        },
        {
            id: "to-the-moon",
            title: "To the Moon",
            description: "Повествовательное приключение о двух врачах, исполняющих последнее желание пациента.",
            fullDescription: "Два врача используют технологию, позволяющую проникать в воспоминания умирающего человека и изменять восприятие его прошлого. История раскрывается через последовательное исследование воспоминаний и отношений главного героя.",
            genres: ["adventure", "narrative", "rpg"],
            developer: "Freebird Games",
            publisher: "Freebird Games / Serenity Forge",
            releaseYear: 2011,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/to-the-moon.png"
        },
        {
            id: "blue-prince",
            title: "Blue Prince",
            description: "Загадочное приключение о поместье, планировка которого меняется каждый день.",
            fullDescription: "Игрок исследует поместье Маунт-Холли, самостоятельно выбирая, какие комнаты будут появляться за закрытыми дверями. Поиск комнаты 46 требует планирования маршрутов, решения загадок и внимательного изучения найденных предметов и подсказок.",
            genres: ["puzzle", "adventure", "strategy", "exploration"],
            developer: "Dogubomb",
            publisher: "Raw Fury",
            releaseYear: 2025,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/blue-prince.jpg"
        },
        {
            id: "animal-well",
            title: "Animal Well",
            description: "Атмосферная метроидвания-головоломка о тайнах необычного подземного лабиринта.",
            fullDescription: "Игрок исследует плотный взаимосвязанный лабиринт, собирает предметы и использует их необычными способами для взаимодействия с окружением. Игра делает акцент на наблюдении, поиске секретов и самостоятельном понимании игровых систем.",
            genres: ["metroidvania", "puzzle", "exploration", "platformer"],
            developer: "Shared Memory",
            publisher: "Bigmode",
            releaseYear: 2024,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/animal-well.jpg"
        },
        {
            id: "ori-and-the-blind-forest",
            title: "Ori and the Blind Forest",
            description: "Платформенное приключение о духе Ори, который пытается спасти лес Нибель.",
            fullDescription: "История рассказывает о маленьком духе Ори, отправившемся восстановить равновесие в лесу Нибель. Игрок исследует красочные локации, осваивает новые способности и преодолевает платформенные испытания.",
            genres: ["metroidvania", "platformer", "adventure", "action"],
            developer: "Moon Studios",
            publisher: "Xbox Game Studios",
            releaseYear: 2015,
            platforms: ["pc", "xbox", "nintendo-switch"],
            cover: "assets/covers/ori-and-the-blind-forest.jpg"
        },
        {
            id: "clair-obscur-expedition-33",
            title: "Clair Obscur: Expedition 33",
            description: "Фэнтезийная ролевая игра с пошаговыми боями и реактивными действиями в реальном времени.",
            fullDescription: "Экспедиция отправляется уничтожить Художницу, чьи действия ежегодно приводят к исчезновению людей определённого возраста. Исследование фантастического мира сочетается с пошаговыми сражениями, в которых игрок может уклоняться, парировать и выполнять действия в реальном времени.",
            genres: ["rpg", "action", "adventure"],
            developer: "Sandfall Interactive",
            publisher: "Kepler Interactive",
            releaseYear: 2025,
            platforms: ["pc", "playstation", "xbox"],
            cover: "assets/covers/clair-obscur-expedition-33.jpg"
        },
        {
            id: "detroit-become-human",
            title: "Detroit: Become Human",
            description: "Интерактивная драма о разумных андроидах и будущем человеческого общества.",
            fullDescription: "Сюжет развивается через истории трёх андроидов, чьи решения влияют на дальнейшие события. Игрок исследует локации, выбирает варианты действий и диалогов, а последствия решений формируют различные сюжетные ветви.",
            genres: ["adventure", "narrative", "thriller"],
            developer: "Quantic Dream",
            publisher: "Sony Interactive Entertainment / Quantic Dream",
            releaseYear: 2018,
            platforms: ["pc", "playstation"],
            cover: "assets/covers/detroit-become-human.jpg"
        },
        {
            id: "heavy-rain",
            title: "Heavy Rain",
            description: "Интерактивный психологический триллер о поисках серийного убийцы.",
            fullDescription: "История следует за несколькими персонажами, вовлечёнными в расследование преступлений, связанных с так называемым Убийцей оригами. Игрок принимает решения, исследует окружение и проходит сцены, последствия которых могут изменить ход истории.",
            genres: ["adventure", "narrative", "thriller"],
            developer: "Quantic Dream",
            publisher: "Sony Computer Entertainment / Quantic Dream",
            releaseYear: 2010,
            platforms: ["pc", "playstation"],
            cover: "assets/covers/heavy-rain.jpg"
        },
        {
            id: "the-witness",
            title: "The Witness",
            description: "Головоломка от первого лица на острове, полном загадок и визуальных закономерностей.",
            fullDescription: "Игрок исследует открытый остров и решает множество головоломок, основанных на проведении линий по специальным панелям. Новые задачи постепенно знакомят с правилами и закономерностями, которые необходимо самостоятельно обнаруживать в окружающем мире.",
            genres: ["puzzle", "exploration", "adventure"],
            developer: "Thekla, Inc.",
            publisher: "Thekla, Inc.",
            releaseYear: 2016,
            platforms: ["pc", "playstation", "xbox"],
            cover: "assets/covers/the-witness.jpg"
        },
        {
            id: "return-of-the-obra-dinn",
            title: "Return of the Obra Dinn",
            description: "Детективное приключение о расследовании судьбы пропавшего торгового корабля.",
            fullDescription: "В роли страхового инспектора игрок поднимается на борт корабля «Обра Динн», вернувшегося в порт без команды. С помощью особого карманного устройства он восстанавливает последние мгновения жизни пассажиров и пытается установить, что произошло с каждым из них.",
            genres: ["adventure", "puzzle", "narrative"],
            developer: "Lucas Pope",
            publisher: "3909",
            releaseYear: 2018,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/return-of-the-obra-dinn.png"
        },
        {
            id: "subnautica",
            title: "Subnautica",
            description: "Приключение на океанической планете, где исследование глубин сочетается с выживанием.",
            fullDescription: "После крушения космического корабля игрок оказывается на планете, почти полностью покрытой океаном. Чтобы выжить, необходимо исследовать подводные биомы, собирать ресурсы, создавать оборудование и строить базы.",
            genres: ["survival", "adventure", "exploration", "open-world"],
            developer: "Unknown Worlds Entertainment",
            publisher: "Unknown Worlds Entertainment",
            releaseYear: 2018,
            platforms: ["pc", "playstation", "xbox", "nintendo-switch"],
            cover: "assets/covers/subnautica.jpg"
        },
        {
            id: "grand-theft-auto-vi",
            title: "Grand Theft Auto VI",
            description: "Криминальный экшен с открытым миром в вымышленном штате Леонида.",
            fullDescription: "События разворачиваются в современном вымышленном штате Леонида, включая возвращение в Вайс-Сити. История следует за Джейсоном и Люсией, которые оказываются втянуты в масштабный криминальный заговор.",
            genres: ["action", "open-world", "adventure"],
            developer: "Rockstar Games",
            publisher: "Rockstar Games",
            releaseYear: 2026,
            platforms: ["playstation", "xbox"],
            cover: "assets/covers/grand-theft-auto-vi.png"
        },
        {
            id: "baldurs-gate-3",
            title: "Baldur's Gate 3",
            description: "Масштабная ролевая игра в мире Forgotten Realms с пошаговыми сражениями и нелинейным сюжетом.",
            fullDescription: "Группа героев заражается паразитом, способным превратить их в иллитидов. Игрок отправляется в путешествие, чтобы найти способ избавиться от заражения. Исследование мира, тактические пошаговые сражения, диалоги и решения влияют на развитие истории и отношения с персонажами.",
            genres: ["rpg", "adventure", "strategy"],
            developer: "Larian Studios",
            publisher: "Larian Studios",
            releaseYear: 2023,
            platforms: ["pc", "playstation", "xbox"],
            cover: "assets/covers/baldurs-gate-3.jpg"
        },
        {
            id: "genshin-impact",
            title: "Genshin Impact",
            description: "Бесплатная ролевая игра с открытым миром, исследованием и сражениями с использованием стихий.",
            fullDescription: "Игрок отправляется в путешествие по фантастическому миру Тейват в поисках своего потерянного близнеца. Исследование разнообразных регионов, выполнение заданий и сражения основаны на использовании разных персонажей и комбинаций стихийных способностей.",
            genres: ["rpg", "action", "adventure", "open-world"],
            developer: "HoYoverse (miHoYo)",
            publisher: "HoYoverse",
            releaseYear: 2020,
            platforms: ["pc", "playstation", "xbox"],
            cover: "assets/covers/genshin-impact.jpg"
        }
    ]
};
