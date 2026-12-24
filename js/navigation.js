// The native disclosure works on its own, including when JavaScript is off.
(() => {
    const menu = document.querySelector('.history-menu');
    if (!menu) return;

    // Native media controls move focus inside their own shadow tree.
    const root = document.documentElement;
    const header = document.querySelector('.site-header');
    document.addEventListener('keydown', () => root.classList.add('keyboard'), true);
    document.addEventListener('pointerdown', () => root.classList.remove('keyboard'), true);

    // Reverse tabbing and reflow can leave focus under a sticky, wrapping header.
    function revealFocus() {
        const target = document.activeElement;
        if (!root.classList.contains('keyboard') || !target || target === document.body ||
            target.closest('.site-header, dialog') || getComputedStyle(header).position !== 'sticky') return;
        const top = header.getBoundingClientRect().bottom + 6;
        const rect = target.getBoundingClientRect();
        if (rect.top < top && rect.height <= innerHeight - top) {
            window.scrollBy(0, rect.top - top);
        }
    }
    document.addEventListener('focusin', () => requestAnimationFrame(revealFocus));
    document.addEventListener('toggle', event => {
        if (event.target.matches('details')) requestAnimationFrame(revealFocus);
    }, true);

    function closeOutside(event) {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !menu.open) return;
        menu.open = false;
        menu.querySelector('summary').focus();
    });
})();
