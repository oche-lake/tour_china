(() => {
    if (!('serviceWorker' in navigator) || !window.isSecureContext || location.protocol === 'file:') return;
    // VS Code Live Server injects a reload script, changing the bytes the offline
    // manifest verifies. Let that preview read edits straight from the server.
    if (Array.from(document.body.childNodes).some(node =>
        node.nodeType === Node.COMMENT_NODE && node.data.trim() === 'Code injected by live-server')) return;

    const url = new URL('../sw.js', document.currentScript.src);
    const buttons = document.querySelectorAll('.offline-save');
    const status = document.createElement('span');
    status.className = 'sr';
    status.role = 'status';
    document.body.append(status);

    let current;
    function display(key, disabled) {
        current = {key, disabled};
        const label = RR.t(key);
        status.lang = RR.lang === 'zh' ? 'zh' : 'en';
        status.textContent = label;
        for (const button of buttons) {
            button.hidden = false;
            button.lang = status.lang;
            button.textContent = label;
            button.disabled = disabled;
        }
    }
    RR.onChange(() => {
        if (current) display(current.key, current.disabled);
    });
    async function connect() {
        await navigator.serviceWorker.register(url, { updateViaCache: 'none' });
        const registration = await navigator.serviceWorker.ready;
        function ask(type) {
            const channel = new MessageChannel();
            channel.port1.onmessage = ({data}) => {
                if (data === 'ready') display('offline.saved', true);
                else if (data === 'error') display('offline.retry', false);
                else display('offline.save', false);
            };
            registration.active.postMessage(type, [channel.port2]);
        }
        buttons.forEach(button => {
            button.onclick = () => {
                display('offline.saving', true);
                ask('save');
            };
        });
        ask('status');
    }
    connect().catch(error => console.warn('Offline saving unavailable', error));
})();
