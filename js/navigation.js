// The native disclosure works on its own, including when JavaScript is off.
(() => {
    const menu = document.querySelector('.history-menu');
    if (!menu) return;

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
