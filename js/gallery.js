const viewer = document.querySelector('#viewer');

if (typeof viewer.showModal === 'function') {
    for (const zoom of document.querySelectorAll('.zoom')) {
        zoom.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const caption = zoom.nextElementSibling;
            const link = caption.querySelector('a');
            viewer.querySelector('img').src = zoom.href;
            viewer.querySelector('h3').textContent = caption.querySelector('h3').textContent;
            viewer.querySelector('p').textContent = zoom.querySelector('img').alt;
            viewer.querySelector('a').href = link.href;
            viewer.querySelector('a').textContent = link.textContent;
            viewer.showModal();
        });
    }
}
