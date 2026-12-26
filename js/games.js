(() => {
    const {element, artwork, catalog} = CultureGuide;

    function list(en, zh) {
        const items = element('ul');
        zh.forEach((item, i) => items.append(element('li', '', en[i], item)));
        return items;
    }

    function market(content, source, en) {
        const data = source.overview.market;
        const date = source.meta.updatedAt;
        content.querySelector('.catalog-source').append(element('p', '',
            'Figures are current as of ' + date + ' and may change.',
            '数据截至 ' + date + '，此后可能有变化。'));
        const cards = element('div', 'market-cards');
        // Keep the report's units and decimal strings intact. One 亿 is 100 million.
        function stat(label, zh, value, growth) {
            const card = element('article', 'catalog-card');
            card.append(element('h4', '', label, zh),
                        element('strong', 'market-value', value.replace(/亿元?$/, ''), value));
            card.append(growth
                ? element('p', '', 'Up ' + growth + ' year over year', '同比增长 ' + growth)
                : element('p', '', 'Of domestic game revenue', '占国内游戏市场收入的比例'));
            cards.append(card);
        }
        stat('Revenue (¥100 million)', '国内游戏市场收入', data.revenueCNY, data.revenueGrowth);
        stat('Players (100 million)', '游戏用户规模', data.users, data.usersGrowth);
        stat('Mobile revenue (¥100 million)', '移动游戏收入', data.mobileRevenueCNY, data.mobileGrowth);
        stat('Mobile share', '移动游戏占比', data.mobileShare);
        content.querySelector('#game-market').append(
            element('h3', 'catalog-heading', 'China’s games market in ' + data.year, data.year + ' 年中国游戏市场'),
            element('p', '', en.overview.summary, source.overview.summary), cards
        );
    }

    function timeline(container, history, translations) {
        const stops = [];
        function expand(active) {
            for (const {button, panel} of stops) {
                button.setAttribute('aria-expanded', String(button === active));
                panel.hidden = button !== active;
            }
        }
        history.forEach((era, i) => {
            const en = translations[i];
            const button = element('button', 'era-button');
            button.type = 'button';
            button.id = 'era-' + i;
            button.append(element('strong', '', era.years.replace('至今', 'present'), era.years),
                          element('span', '', en.era, era.era));
            const panel = element('div', 'era-story');
            panel.id = 'era-story-' + i;
            panel.setAttribute('role', 'region');
            panel.setAttribute('aria-labelledby', button.id);
            button.setAttribute('aria-controls', panel.id);
            panel.append(element('p', '', en.description, era.description), list(en.milestones, era.milestones));
            button.addEventListener('click', () => expand(panel.hidden ? button : null));
            stops.push({button, panel});
            container.append(button, panel);
        });
        expand(stops[0].button);
    }

    function guideCards(container, rows, translations, key) {
        for (const item of rows) {
            const en = translations[item[key]];
            const card = element('article', 'catalog-card');
            card.append(element('h4', '', item.nameEn, item.name));
            if (item.founded) {
                card.append(element('p', 'catalog-tag',
                    [item.founded, en.headquarters, en.type].join(' · '),
                    [item.founded + ' 年', item.headquarters, item.type].join(' · ')));
            }
            card.append(element('p', '', en.note, item.note),
                        element('p', 'game-examples', en.representative.join(' · '), item.representative.join('、')));
            container.append(card);
        }
    }

    function topics(content, source, en) {
        const esports = content.querySelector('#game-esports');
        const leagues = element('div', 'catalog-grid');
        source.esports.leagues.forEach((league, i) => {
            const tr = en.esports.leagues[i];
            const card = element('article', 'catalog-card');
            const since = league.since ? ' · ' + league.since : '';
            card.append(element('h4', '', tr.name, league.name),
                        element('p', 'catalog-tag', tr.game + ' · ' + tr.host + since, league.game + ' · ' + league.host + since),
                        element('p', '', tr.note, league.note));
            leagues.append(card);
        });
        esports.append(element('p', '', en.esports.summary, source.esports.summary), leagues,
                       list(en.esports.milestones, source.esports.milestones));

        const regulation = content.querySelector('#game-regulation');
        regulation.append(element('p', '', en.regulation.summary, source.regulation.summary));
        for (const key of ['gameApproval', 'antiAddiction']) {
            const original = source.regulation[key], translated = en.regulation[key];
            regulation.append(element('h4', '', translated.name, original.name),
                              element('p', '', translated.note, original.note));
        }
        const traits = content.querySelector('#game-traits');
        source.culturalTraits.forEach((item, i) => {
            traits.append(element('li', '', en.culturalTraits[i].text, item));
        });
    }

    function browser(content, source, en, icons) {
        const genre = content.querySelector('#game-genre');
        const platform = content.querySelector('#game-platform');
        const order = content.querySelector('#game-year');
        const results = content.querySelector('#game-list');
        const genres = new Map();
        const platforms = new Set();
        for (const game of source.games) {
            genres.set(game.genre, en.games[game.name].genre);
            game.platform.forEach(p => platforms.add(p));
        }

        // Native options take plain text. Keep the source values stable across language switches.
        function options(select, rows) {
            const selected = select.value;
            select.replaceChildren(...rows.map(([value, english, chinese]) =>
                new Option(english === chinese ? english : RR.pick(english, chinese), value)));
            if (rows.some(([value]) => value === selected)) select.value = selected;
        }
        function labels() {
            const choices = [...genres].map(([zh, label]) => [zh, label, zh]);
            const locale = RR.lang === 'zh' ? 'zh' : 'en';
            const col = locale === 'zh' ? 2 : 1;
            choices.sort((a, b) => a[col].localeCompare(b[col], locale));
            options(genre, [['', 'All genres', '全部类型'], ...choices]);
            const devices = [...platforms].map(p => [p, en.platforms[p].name, p]);
            options(platform, [['', 'All platforms', '全部平台'], ...devices]);
            options(order, [
                ['popular', 'Popular picks', '热门精选'],
                ['desc', 'Newest first', '从新到旧'],
                ['asc', 'Oldest first', '从旧到新']
            ]);
        }

        function gameCard(game) {
            const tr = en.games[game.name];
            const card = element('article', 'catalog-card game-card');
            const devices = game.platform.map(p => en.platforms[p].name);
            const year = game.year;
            const icon = icons[game.name];
            const identity = element('div', 'game-identity');
            const title = element('h2', 'game-title');
            const label = element(icon?.source ? 'a' : 'span', '', tr.title || game.nameEn, game.name);
            if (icon?.source) {
                label.href = icon.source;
                label.target = '_blank';
                label.rel = 'noopener noreferrer';
            }
            title.append(label);
            const details = element('div');
            details.append(title, element('p', 'game-studio', tr.developer, game.developer));
            identity.append(artwork('games', icon, game.name), details);
            const platforms = element('div', 'game-platforms');
            game.platform.forEach((p, i) => platforms.append(element('span', '', devices[i], p)));
            card.append(identity, element('p', 'catalog-tag',
                (year ?? 'Year unknown') + ' · ' + tr.genre, (year ?? '年份未定') + ' · ' + game.genre));
            // The publisher reports franchise downloads, not a unique player count.
            const note = game.name === '明日方舟'
                ? '二次元塔防代表作，系列游戏在全球的累计下载量已超过一亿次。'
                : game.significance;
            card.append(element('p', '', tr.significance, note), platforms);
            return card;
        }

        function filter() {
            const matches = source.games.filter(game =>
                (!genre.value || game.genre === genre.value) &&
                (!platform.value || game.platform.includes(platform.value)));
            // The build embeds games in the order listed in game-selection.json.
            if (order.value !== 'popular') {
                matches.sort((a, b) => {
                    if (a.year == null || b.year == null) return Number(a.year == null) - Number(b.year == null);
                    return order.value === 'asc' ? a.year - b.year : b.year - a.year;
                });
            }
            results.replaceChildren(...matches.map(gameCard));
            const count = matches.length;
            content.querySelector('#game-count').replaceChildren(RR.pair(
                count + ' of ' + source.games.length + ' games', '共 ' + source.games.length + ' 款，显示 ' + count + ' 款'
            ));
            content.querySelector('.catalog-empty').hidden = !!count;
        }
        labels();
        RR.onChange(labels);
        for (const select of [genre, platform, order]) select.addEventListener('change', filter);
        content.querySelector('#game-reset').addEventListener('click', () => {
            genre.value = platform.value = '';
            order.value = 'popular';
            filter();
            genre.focus();
        });
        filter();
    }

    catalog((content, {source, en, icons}) => {
        market(content, source, en);
        content.querySelector('.catalog-source').append(element('p', '',
            'Game titles link to the sources for the icons and covers. Artwork belongs to the respective rights holders.',
            '点击游戏名称即可查看图标或封面的来源，图片版权归各权利人所有。'));
        timeline(content.querySelector('#game-timeline'), source.history, en.history);
        guideCards(content.querySelector('#game-genres'), source.genres, en.genres, 'id');
        guideCards(content.querySelector('#game-companies'), source.companies, en.companies, 'name');
        topics(content, source, en);
        browser(content, source, en, icons);
    });
})();
