(() => {
    const {element, load} = CultureGuide;
    const pageSize = 30;

    // Keep the catalog spelling for music apps, even when reading English titles.
    function copyControl(song, row) {
        const text = song.title + ' ' + song.artist;
        const button = element('button', 'action song-copy');
        button.type = 'button';
        button.setAttribute('aria-describedby', row.id);
        const label = element('span');
        label.setAttribute('aria-live', 'polite');
        const setLabel = key => label.replaceChildren(RR.pair(RR.t(key, {}, 'en'), RR.t(key, {}, 'zh')));
        setLabel('travel.copy');
        button.append(label);
        let reset;
        button.addEventListener('click', async () => {
            clearTimeout(reset);
            try {
                await navigator.clipboard.writeText(text);
                setLabel('travel.copied');
            } catch {
                // Leave the exact search string visible and selected for manual copying.
                let original = row.querySelector('.song-original');
                if (!original) {
                    original = element('span', 'song-original localized');
                    original.lang = 'zh';
                    original.textContent = text;
                    row.append(original);
                }
                const range = document.createRange();
                range.selectNodeContents(original);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                setLabel('travel.manual');
            }
            reset = setTimeout(() => setLabel('travel.copy'), 3500);
        });
        return button;
    }

    // Match punctuation variants such as G.E.M. and GEM, and pasted title + artist pairs.
    const normalize = value => value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{P}\s]/gu, '');
    const credit = name => name.split('（')[0];

    load('music', (content, source, en) => {
        const search = content.querySelector('#music-search');
        const chips = content.querySelector('.music-chips');
        const description = content.querySelector('#category-description');
        const songs = content.querySelector('#song-list');
        const singers = content.querySelector('#singer-list');
        const more = content.querySelector('#music-more');
        const categories = new Map(source.categories.map(item => [item.id, item]));
        // The artist's official title for China Girl is 佳人. Keep the source file intact.
        const artists = source.singers.map(s => s.id === 's69'
            ? {...s, representativeSongs: s.representativeSongs.map(title => title === '佳仁' ? '佳人' : title)}
            : s);
        const profiles = new Map(artists.map(s => [credit(s.name), s]));
        const tracks = source.songs.map(song => {
            const translated = en.songs[song.id];
            const performers = song.artist.split('、').map(name => profiles.get(credit(name))).filter(Boolean);
            const aliases = performers.flatMap(s => [s.name, s.nameEn]);
            const keywords = [song.title, song.artist, translated.title, translated.artist, ...aliases];
            return {song, translated, performers, index: keywords.map(normalize)};
        });
        let category = '', matches = [], shown = 0, timer;

        function songCard({song, translated}) {
            const card = element('article', 'song-card');
            const info = element('div');
            info.id = 'track-' + song.id;
            const style = categories.get(song.category);
            info.append(element('span', 'catalog-tag', style.nameEn, style.name),
                        element('h3', '', translated.title, song.title),
                        element('p', '', translated.artist, song.artist));
            card.append(info, copyControl(song, info));
            return card;
        }

        function singerCard(singer) {
            const translated = en.singers[singer.id];
            const card = element('article', 'catalog-card');
            card.append(element('span', 'catalog-tag', translated.tags.join(' · '), singer.tags.join(' · ')),
                        element('h3', '', singer.nameEn, singer.name));
            const list = element('ul');
            singer.representativeSongs.forEach((song, n) => {
                list.append(element('li', '', translated.representativeSongs[n], song));
            });
            card.append(list);
            return card;
        }

        function showNext() {
            const batch = matches.slice(shown, shown + pageSize).map(songCard);
            songs.append(...batch);
            shown += batch.length;
            more.hidden = shown >= matches.length;
            const next = Math.min(pageSize, matches.length - shown);
            more.replaceChildren(RR.pair('Show more (' + next + ')', '再显示 ' + next + ' 首'));
            return batch[0];
        }

        function updateCount() {
            const count = matches.length, artistCount = singers.childElementCount;
            const totals = count + (count === 1 ? ' song' : ' songs') + ' · ' +
                artistCount + (artistCount === 1 ? ' singer' : ' singers');
            content.querySelector('#music-count').replaceChildren(RR.pair(
                totals + (shown < count ? ' · Showing ' + shown : ''),
                count + ' 首歌 · ' + artistCount + ' 位歌手' + (shown < count ? ' · 已显示 ' + shown + ' 首' : '')
            ));
        }

        function filter() {
            clearTimeout(timer);
            const words = search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
            const includes = fields => words.every(word => fields.some(text => text.includes(word)));
            const eligible = tracks.filter(t => !category || t.song.category === category);
            matches = eligible.filter(t => includes(t.index));
            const available = new Set(eligible.flatMap(t => t.performers));
            const matchedArtists = new Set(matches.flatMap(t => t.performers));
            // The singer profiles also mention songs outside the main list.
            const people = artists.filter(s => {
                if (category && !available.has(s)) return false;
                const profile = [s.name, s.nameEn, ...s.representativeSongs, ...en.singers[s.id].representativeSongs];
                return matchedArtists.has(s) || includes(profile.map(normalize));
            });
            singers.replaceChildren(...people.map(singerCard));
            content.querySelector('#singers').hidden = !people.length;
            content.querySelector('#songs').hidden = !matches.length;
            content.querySelector('.catalog-empty').hidden = !!matches.length;
            if (!matches.length && people.length) content.querySelector('#singers').open = true;
            songs.replaceChildren();
            shown = 0;
            showNext();
            updateCount();
        }

        function select(id) {
            category = id;
            for (const button of chips.querySelectorAll('button')) {
                button.setAttribute('aria-pressed', String(button.value === id));
            }
            description.hidden = !id;
            if (id) description.replaceChildren(RR.pair(en.categories[id].description, categories.get(id).description));
            filter();
        }

        for (const item of [{id: '', nameEn: 'All', name: '全部'}, ...source.categories]) {
            const button = element('button', 'action', item.nameEn, item.name);
            button.type = 'button';
            button.value = item.id;
            button.addEventListener('click', () => select(item.id));
            chips.append(button);
        }
        search.placeholder = RR.pick('Title or artist', '歌名或歌手');
        RR.onChange(() => { search.placeholder = RR.pick('Title or artist', '歌名或歌手'); });
        search.addEventListener('input', () => {
            clearTimeout(timer);
            timer = setTimeout(filter, 150);
        });
        content.querySelector('#music-reset').addEventListener('click', () => {
            search.value = '';
            content.querySelector('#singers').open = false;
            content.querySelector('#songs').open = true;
            select('');
            search.focus();
        });
        more.addEventListener('click', () => {
            const first = showNext();
            updateCount();
            first.querySelector('button').focus();
        });
        select('');
    });
})();
