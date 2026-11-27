const installButton = document.querySelector('#install-button');
let installPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./service-worker.js', {
        updateViaCache: 'none'
      });
      if (navigator.onLine) {
        try {
          await registration.update();
        } catch (error) {
          console.error('Solve My Ego could not check for an app update:', error);
        }
      }
    } catch (error) {
      console.error('Solve My Ego offline support could not start:', error);
    }
  });
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  installButton.classList.remove('hidden');
});

installButton.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.classList.add('hidden');
});

window.addEventListener('appinstalled', () => {
  installPrompt = null;
  installButton.classList.add('hidden');
});
