const viewer = document.querySelector('#viewer');

if (typeof viewer.showModal === 'function') {
    for (const zoom of document.querySelectorAll('.zoom')) {
        zoom.setAttribute('aria-haspopup', 'dialog');
        zoom.setAttribute('aria-controls', viewer.id);
        zoom.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const caption = zoom.nextElementSibling;
            const link = caption.querySelector('a');
            const preview = zoom.querySelector('img');
            viewer.querySelector('img').src = zoom.href;
            viewer.querySelector('h3').replaceChildren(...caption.querySelector('h3').cloneNode(true).childNodes);
            viewer.querySelector('p').replaceChildren(RR.pair(preview.dataset.altEn, preview.dataset.altZh));
            viewer.querySelector('a').href = link.href;
            viewer.querySelector('a').replaceChildren(...link.cloneNode(true).childNodes);
            viewer.showModal();
        });
    }
}
