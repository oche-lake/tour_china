(() => {
    const {element, artwork, catalog} = CultureGuide;

    // Qishui share IDs exceed JavaScript's safe integer range. Keep them as strings.
    function qishuiLink(kind, id, en, zh) {
        const link = element('a', '', en, zh);
        const base = 'https://music.douyin.com/qishui';
        link.href = id ? base + '/share/' + kind + '?' + kind + '_id=' + id : base;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        return link;
    }

    function artistId(qishui, name) {
        return qishui.artists[name.split('（')[0]];
    }

    // Keep the catalog spelling for music apps, even when reading English titles.
    function copyControl(song, row) {
        const text = song.title + ' ' + song.artist;
        const button = element('button', 'song-copy');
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

    // Some profile highlights are absent from the genre playlists. Include those,
    // all credited collaborations and the remaining solo songs, without duplicates.
    function tracksFor(artist, source, en) {
        const name = artist.name.split('（')[0];
        const tracks = new Map();
        artist.representativeSongs.forEach((title, index) => {
            if (artist.id === 's69' && title === '佳仁') title = '佳人';
            tracks.set(title, {
                song: {title, artist: artist.name},
                translated: {title: en.singers[artist.id].representativeSongs[index], artist: artist.nameEn}
            });
        });
        for (const song of source.songs) {
            if (song.artist.split('、').some(n => n.split('（')[0] === name)) {
                tracks.set(song.title, {song, translated: en.songs[song.id]});
            }
        }
        return [...tracks.values()];
    }

    function byPopularity(a, b, stats) {
        // The supplied ranks break ties between rounded scores. Profile-only songs go last.
        return (stats[a.id]?.rank ?? Number.MAX_SAFE_INTEGER) - (stats[b.id]?.rank ?? Number.MAX_SAFE_INTEGER);
    }

    function rankedArtists({source, en, popularity}) {
        const artists = source.singers.map(artist => {
            const tracks = tracksFor(artist, source, en);
            tracks.sort((a, b) => byPopularity(a.song, b.song, popularity.tracks));
            return {artist, tracks, stat: popularity.artists[artist.id]};
        });
        return artists.sort((a, b) => a.stat.rank - b.stat.rank);
    }

    function downloadCsv(filename, rows) {
        // Excel uses the UTF-8 marker to recognize the Chinese titles.
        const quote = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
        const csv = rows.map(row => row.map(quote).join(',')).join('\r\n');
        const file = new Blob(['\uFEFF', csv], {type: 'text/csv;charset=utf-8'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }

    function rankingData(section, artists, songs, {source, en, popularity}) {
        const {asOf} = popularity;
        section.querySelector('.ranking-data p').append(RR.pair(
            'The ' + asOf + ' rankings combine comment counts from NetEase Cloud Music and QQ Music with owner counts from KuGou. ' +
            'For each platform, the index applies log10(count + 1) and scales the results to 0–100. The score averages the available platform scores. ' +
            'Artist scores use totals across credited songs. Some matches use covers or alternate recordings. The song download includes the sources and matching notes.',
            '截至 ' + asOf + '，综合热度指数采用网易云音乐和 QQ 音乐的评论数，以及酷狗音乐的拥有量。' +
            '各平台的数据先取 log10（数值 + 1），再分别换算到 0–100 分，最后对可用平台的分数取平均值。' +
            '歌手热度按各平台的署名歌曲合计数据计算。部分曲目采用翻唱或其他版本，详见下载文件中的来源和匹配备注。'
        ));
        section.querySelector('#export-artists').onclick = () => {
            const rows = [['Rank 排名', 'Artist 歌手', 'English name 英文名', 'Songs 收录歌曲数',
                'NetEase comments 网易云评论总数', 'QQ Music comments QQ音乐评论总数', 'KuGou owners 酷狗拥有量总数',
                'Popularity score 综合热度指数', 'Included song IDs 计入的歌曲编号', 'Excluded titles 未计入歌曲', 'As of 截至日期']];
            artists.forEach(({artist, tracks, stat}) => {
                const ids = tracks.filter(({song}) => song.id).map(({song}) => song.id);
                const excluded = tracks.filter(({song}) => !song.id).map(({song}) => song.title);
                rows.push([stat.rank, artist.name, artist.nameEn, stat.trackCount, stat.neteaseComments,
                    stat.qqComments, stat.kugouOwners, stat.score, ids.join(' '), excluded.join('、'), asOf]);
            });
            downloadCsv('artists-' + asOf + '.csv', rows);
        };
        section.querySelector('#export-songs').onclick = () => {
            const rows = [['Song ID 歌曲编号', 'Overall rank 总排名', 'Genre 分类', 'Playlist position 歌单顺序',
                'Song 歌名', 'English title 英文歌名', 'Artists 歌手', 'Artists in English 歌手英文名',
                'NetEase comments 网易云评论数', 'QQ Music comments QQ音乐评论数', 'KuGou owners 酷狗拥有量',
                'Popularity score 综合热度指数', 'Platforms 数据完整性', 'Matching notes', '匹配备注',
                'NetEase 网易云链接', 'QQ Music QQ音乐链接', 'KuGou 酷狗链接', 'NetEase live version 网易云现场版', 'As of 截至日期']];
            const genres = new Map(source.categories.map(c => [c.id, c.nameEn + ' · ' + c.name]));
            const positions = new Map();
            for (const song of songs) {
                const stat = popularity.tracks[song.id], translated = en.songs[song.id];
                const position = (positions.get(song.category) || 0) + 1;
                positions.set(song.category, position);
                rows.push([song.id, stat.rank, genres.get(song.category), position, song.title, translated.title,
                    song.artist, translated.artist, stat.neteaseComments, stat.qqComments, stat.kugouOwners, stat.score,
                    stat.coverage, stat.noteEn, stat.note, stat.neteaseUrl, stat.qqUrl, stat.kugouUrl,
                    stat.live ? 'Live 现场版' : '', asOf]);
            }
            downloadCsv('songs-' + asOf + '.csv', rows);
        };
    }

    function artistGallery(grid, artists, {photos, qishui}) {
        const drawer = element('section', 'artist-songs');
        drawer.id = 'artist-songs';
        drawer.hidden = true;
        grid.append(drawer);
        let current;

        function collapse() {
            current.setAttribute('aria-expanded', 'false');
            drawer.hidden = true;
            current = null;
        }

        function close() {
            const trigger = current;
            collapse();
            trigger.focus();
        }

        function open(button, artist, tracks) {
            if (current === button) return collapse();
            if (current) collapse();
            current = button;
            current.setAttribute('aria-expanded', 'true');
            const heading = element('div', 'artist-heading');
            const name = element('h2', '', artist.nameEn, artist.name);
            name.id = 'artist-name';
            heading.append(artwork('artists', photos[artist.id], artist.name), name);
            const profile = qishuiLink('artist', artistId(qishui, artist.name), 'Qishui Music ↗', '汽水音乐 ↗');
            profile.className = 'text-link';
            heading.append(profile);
            const dismiss = element('button', 'drawer-close', 'Close ×', '关闭 ×');
            dismiss.type = 'button';
            dismiss.addEventListener('click', close);
            heading.append(dismiss);

            const list = element('ol', 'artist-tracks');
            tracks.forEach(({song, translated}, i) => {
                const item = element('li');
                const title = element('div', 'track-title');
                const id = song.id ? qishui.tracks[song.id] : qishui.highlights[artist.id]?.[song.title];
                const playlist = qishui.playlists[song.id];
                if (id) {
                    title.append(qishuiLink('track', id, translated.title, song.title));
                } else if (playlist) {
                    const link = qishuiLink('playlist', playlist, translated.title, song.title);
                    link.append(element('small', '', 'MV playlist ↗', 'MV 歌单 ↗'));
                    title.append(link);
                } else {
                    title.append(RR.pair(translated.title, song.title));
                }
                title.id = 'artist-track-' + i;
                if (song.artist.includes('、')) {
                    title.append(element('small', '', translated.artist, song.artist));
                }
                item.append(title, copyControl(song, title));
                list.append(item);
            });
            drawer.replaceChildren(heading, list);
            drawer.setAttribute('aria-labelledby', name.id);
            // Dense grid placement fills the rest of the row. The songs immediately
            // follow their trigger in keyboard order at every viewport width.
            button.after(drawer);
            drawer.hidden = false;
            if (drawer.getBoundingClientRect().top > innerHeight - 135) {
                button.scrollIntoView({block: 'start'});
            }
        }

        grid.addEventListener('keydown', event => {
            if (event.key === 'Escape' && current) close();
        });
        for (const {artist, tracks} of artists) {
            const button = element('button', 'artist-card');
            button.type = 'button';
            button.setAttribute('aria-expanded', 'false');
            button.setAttribute('aria-controls', drawer.id);
            const caption = element('span', 'artist-caption');
            caption.append(element('strong', '', artist.nameEn, artist.name),
                element('span', 'artist-song-count', tracks.length + ' songs', tracks.length + ' 首歌'));
            button.append(artwork('artists', photos[artist.id], artist.name), caption);
            button.addEventListener('click', () => open(button, artist, tracks));
            grid.append(button);
        }
    }

    function playlistRow(song, translated, stat, index, portraits, qishui) {
        const row = element('tr');
        const number = element('td', 'track-no');
        number.textContent = index + 1;
        const title = element('th', 'track-title', translated.title, song.title);
        title.scope = 'row';
        title.id = 'track-' + song.id;
        const artist = element('td', 'track-artist');
        const credit = element('span', 'artist-credit');
        const faces = element('span', 'credit-photos');
        for (const name of song.artist.split('、')) {
            const image = portraits.get(name);
            if (image) faces.append(artwork(image.folder, image.entry, name));
        }
        // A traditional folk song sometimes has no credited performer.
        if (faces.childElementCount) credit.append(faces);
        credit.append(element('span', '', translated.artist, song.artist));
        artist.append(credit);
        const popularity = element('td', 'track-popularity');
        const trackId = qishui.tracks[song.id];
        const playlistId = qishui.playlists[song.id];
        const singer = song.artist.split('、').map(name => artistId(qishui, name)).find(Boolean);
        const link = trackId ? qishuiLink('track', trackId)
            : playlistId ? qishuiLink('playlist', playlistId) : qishuiLink('artist', singer);
        const score = element('span', 'popularity-count');
        const flame = element('span', 'popularity-flame');
        flame.setAttribute('aria-hidden', 'true');
        flame.textContent = '🔥';
        score.append(stat.score, flame);
        link.append(score, element('span', 'sr', ' out of 100', ' 分（满分 100 分）'));
        if (trackId) {
            link.append(element('span', 'sr', 'Qishui Music ↗', '汽水音乐 ↗'));
        } else {
            const label = playlistId ? ['MV playlist ↗', 'MV 歌单 ↗']
                : singer ? ['Artist ↗', '歌手主页 ↗'] : ['Qishui ↗', '汽水音乐 ↗'];
            link.append(element('span', 'link-destination', ...label));
        }
        popularity.append(link);
        if (stat.live) popularity.append(element('small', 'live-version', 'NetEase live version', '网易云现场版'));
        const action = element('td', 'track-action');
        action.append(copyControl(song, title));
        row.append(number, title, artist, popularity, action);
        return row;
    }

    function playlists(section, songs, {source, en, photos, performers, popularity, qishui}) {
        const portraits = new Map();
        for (const singer of source.singers) {
            const image = {folder: 'artists', entry: photos[singer.id]};
            portraits.set(singer.name, image);
            portraits.set(singer.name.split('（')[0], image);
        }
        for (const [name, entry] of Object.entries(performers)) {
            portraits.set(name, {folder: 'performers', entry});
        }
        const genres = section.querySelector('.music-chips');
        const picker = section.querySelector('#playlist-genre');
        const description = section.querySelector('#category-description');
        const list = section.querySelector('#song-list');
        const table = element('table', 'playlist');
        const header = table.createTHead().insertRow();
        for (const [english, chinese] of [['#', '#'], ['Song', '歌名'], ['Artist', '歌手'], ['Popularity', '热度'], ['Copy', '复制']]) {
            const th = element('th', '', english, chinese);
            th.scope = 'col';
            if (english === 'Popularity') th.setAttribute('aria-sort', 'descending');
            header.append(th);
        }
        const rows = table.createTBody();
        const note = element('p', 'popularity-note',
            'Popularity is a score out of 100 based on NetEase Cloud Music, QQ Music and KuGou data as of ' + popularity.asOf + '. Select a score to open Qishui Music. If the song doesn’t open directly, use Copy to search by title and artist.',
            '热度为网易云音乐、QQ 音乐和酷狗音乐的综合评分，满分 100 分（截至 ' + popularity.asOf + '）。点击分数可打开汽水音乐。若未直接打开歌曲，可用“复制”获取歌名和歌手名进行搜索。');
        list.append(note, table);

        function select(category) {
            picker.value = category.id;
            for (const button of genres.querySelectorAll('button')) {
                button.setAttribute('aria-pressed', String(button.value === category.id));
            }
            const tracks = songs.filter(song => song.category === category.id);
            description.replaceChildren(RR.pair(en.categories[category.id].description, category.description));
            table.createCaption().replaceChildren(RR.pair(category.nameEn + ' · ' + tracks.length + ' songs',
                category.name + ' · ' + tracks.length + ' 首歌'));
            rows.replaceChildren(...tracks.map((song, i) =>
                playlistRow(song, en.songs[song.id], popularity.tracks[song.id], i, portraits, qishui)));
        }
        // Narrow screens use a single native picker in place of the wrapped buttons.
        function labelOptions() {
            const selected = picker.value;
            picker.replaceChildren(...source.categories.map(category =>
                new Option(RR.pick(category.nameEn, category.name), category.id)));
            if (selected) picker.value = selected;
        }
        labelOptions();
        RR.onChange(labelOptions);
        picker.addEventListener('change', () => select(source.categories[picker.selectedIndex]));
        for (const category of source.categories) {
            const button = element('button', 'action', category.nameEn, category.name);
            button.value = category.id;
            button.type = 'button';
            button.addEventListener('click', () => select(category));
            genres.append(button);
        }
        select(source.categories[0]);
    }

    catalog((section, data) => {
        const {source} = data;
        const artists = rankedArtists(data);
        const songs = [...source.songs].sort((a, b) => byPopularity(a, b, data.popularity.tracks));
        section.querySelector('#music-count').replaceChildren(RR.pair(
            artists.length + ' featured artists · ' + songs.length + ' playlist tracks', artists.length + ' 位精选歌手 · 歌单共 ' + songs.length + ' 首歌'
        ));
        section.querySelector('.catalog-source').append(element('p', '',
            'Open a card for the artist’s Qishui Music profile. Use Copy to search for a song by its original title and artist. Artist images come from NetEase Cloud Music and QQ Music.',
            '展开卡片即可查看歌手的汽水音乐主页。点击“复制”可用原文歌名和歌手名搜索歌曲。歌手图片来自网易云音乐和 QQ 音乐。'));
        rankingData(section, artists, songs, data);
        artistGallery(section.querySelector('#singer-list'), artists, data);
        playlists(section, songs, data);
    });
})();
