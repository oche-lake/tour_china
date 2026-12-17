(() => {
    if (!('serviceWorker' in navigator) || !window.isSecureContext || location.protocol === 'file:') return;
    const url = new URL('../sw.js', document.currentScript.src);
    const buttons = document.querySelectorAll('.offline-save');
    const status = document.createElement('span');
    status.className = 'sr';
    status.role = 'status';
    document.body.append(status);

    function display(label, disabled) {
        status.textContent = label;
        for (const button of buttons) {
            button.hidden = false;
            button.textContent = label;
            button.disabled = disabled;
        }
    }
    async function connect() {
        await navigator.serviceWorker.register(url, { updateViaCache: 'none' });
        const registration = await navigator.serviceWorker.ready;
        function ask(type) {
            const channel = new MessageChannel();
            channel.port1.onmessage = ({data}) => {
                if (data === 'ready') display('Saved offline ✓', true);
                else if (data === 'error') display('Retry offline download', false);
                else display('Save offline', false);
            };
            registration.active.postMessage(type, [channel.port2]);
        }
        buttons.forEach(button => {
            button.onclick = () => {
                display('Saving…', true);
                ask('save');
            };
        });
        ask('status');
    }
    connect().catch(error => console.warn('Offline saving unavailable', error));
})();
