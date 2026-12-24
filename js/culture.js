// The two Culture collections load independently. Keep the static excerpts on failure.
window.CultureGuide = (() => {
    function element(tag, className, en, zh) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (en !== undefined) {
            node.append(RR.pair(en, zh));
            if (en === zh) node.classList.add('same-label');
        }
        return node;
    }

    async function read(file) {
        const response = await fetch('../data/' + file + '.json');
        if (!response.ok) throw new Error(file + ' returned ' + response.status);
        return response.json();
    }

    async function load(id, render) {
        const section = document.getElementById(id);
        const status = section.querySelector('.catalog-status');
        const content = section.querySelector('.catalog-content');
        const preview = section.querySelector('.catalog-preview');
        // Keep the keyboard position while the focused retry button is replaced.
        if (status.querySelector('button:focus-visible')) {
            status.tabIndex = -1;
            status.focus({preventScroll: true});
        }
        status.replaceChildren(RR.pair('Loading the collection…', '正在加载…'));
        try {
            const [source, en] = await Promise.all([read(id), read(id + '.en')]);
            if (source.meta.updatedAt !== en.meta.updatedAt) throw new Error('Translation date mismatch');
            const updated = source.meta.updatedAt;
            content.querySelector('.catalog-source').replaceChildren(
                element('strong', '', 'Updated ' + updated + ' · English draft for review',
                        '更新于 ' + updated + ' · 英文译文待校对'),
                element('p', '', en.meta.note, source.meta.note)
            );
            render(content, source, en);
            // A collection above a deep link can grow after the browser has already scrolled.
            const target = document.getElementById(location.hash.slice(1));
            const offset = target?.getBoundingClientRect().top;
            const moveFocus = document.activeElement === status || preview.querySelector('a:focus-visible');
            preview.hidden = true;
            content.hidden = false;
            status.replaceChildren();
            if (moveFocus) {
                content.querySelector('input, button, select').focus();
            } else if (target && offset >= 0 && offset < 150 && target !== section &&
                section.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
                target.scrollIntoView({behavior: 'instant'});
            }
        } catch (error) {
            console.warn('Could not load ' + id, error);
            const retry = element('button', 'action', 'Try again', '重试');
            retry.type = 'button';
            retry.addEventListener('click', () => load(id, render));
            const message = location.protocol === 'file:'
                ? RR.pair('Open this page through a web server to browse the full collection.', '请通过网站或本地服务器打开此页，浏览完整内容。')
                : RR.pair('The full collection couldn’t load. Check your connection and try again.', '完整内容加载失败，请检查网络后重试。');
            status.replaceChildren(message, retry);
            if (document.activeElement === status) retry.focus();
        }
    }

    return {element, load};
})();
