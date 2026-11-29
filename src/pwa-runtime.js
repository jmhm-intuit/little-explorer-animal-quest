/* Deployment helpers. No server account, analytics, or online database. */
let waitingWorker = null;
let appWorkerRegistration = null;
let updateReloadRequested = false;
let offlineState = 'Preparing offline files';

function deploymentControls() {
  return `<div class="setting-row"><div><strong>App version &amp; updates</strong>
    <p>${escapeHtml(APP_VERSION)} &middot; Updated ${escapeHtml(APP_UPDATED_AT)}<br>
    Build <code>${escapeHtml(window.APP_BUILD.buildId)}</code><br>
    <span data-offline-status role="status">${escapeHtml(offlineState)}</span></p>
    <p>Updates replace the app code, not your journal. Make a full backup before moving to a new website.</p></div>
    <button class="btn green" data-deployment-action="check">${v3Icon('retry')} Check for updates</button></div>`;
}

function setOfflineState(message) {
  offlineState = message;
  document.querySelectorAll('[data-offline-status]').forEach(el => { el.textContent = message; });
}

function showAppUpdate(worker) {
  if (!worker || worker.state === 'redundant') return;
  waitingWorker = worker;
  document.getElementById('v3-update')?.remove();
  const banner = document.createElement('div');
  banner.id = 'v3-update';
  banner.className = 'v3-update';
  banner.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.textContent = 'An Animal Quest update is ready.';
  const button = document.createElement('button');
  button.dataset.v3 = 'update-app';
  button.textContent = 'Save & update';
  banner.append(text, button);
  document.body.appendChild(banner);
  setOfflineState('Update downloaded; ready when you are');
}

async function setupServiceWorker() {
  if (location.protocol === 'file:') {
    setOfflineState('File preview only. Use the local server or your HTTPS website.');
    return;
  }
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    setOfflineState('Offline installation needs HTTPS or localhost in a supported browser.');
    return;
  }
  try {
    appWorkerRegistration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    const registration = appWorkerRegistration;
    if (registration.active) setOfflineState('Offline files are ready');
    const watchWorker = worker => {
      if (!worker) return;
      const stateChanged = () => {
        if (worker.state === 'installed') {
          if (navigator.serviceWorker.controller) showAppUpdate(worker);
          else setOfflineState('Offline files are ready');
        }
        if (worker.state === 'activated') setOfflineState('Offline files are ready');
        if (worker.state === 'redundant') setOfflineState('Offline download was interrupted. Reconnect and check for updates.');
      };
      worker.addEventListener('statechange', stateChanged);
      stateChanged();
    };
    if (registration.waiting) showAppUpdate(registration.waiting);
    watchWorker(registration.installing);
    registration.addEventListener('updatefound', () => watchWorker(registration.installing));
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updateReloadRequested) location.reload();
    });
    navigator.serviceWorker.ready.then(() => {
      if (!waitingWorker) setOfflineState('Offline files are ready');
    });
    window.addEventListener('online', () => registration.update().catch(() => {}));
    await registration.update();
  } catch (error) {
    setOfflineState('Offline download is not ready. Reconnect and check for updates.');
    console.warn('Offline setup:', error);
  }
}

async function checkAppUpdates() {
  const button = document.querySelector('[data-deployment-action="check"]');
  if (button) button.disabled = true;
  try {
    if (!navigator.onLine) { toast('Connect to the internet to check for updates. Your saved journal still works offline.'); return; }
    if (!appWorkerRegistration) await setupServiceWorker();
    if (!appWorkerRegistration) { toast(offlineState); return; }
    await appWorkerRegistration.update();
    if (appWorkerRegistration.waiting) showAppUpdate(appWorkerRegistration.waiting);
    else if (appWorkerRegistration.installing) toast('Downloading the app for offline use.');
    else toast('Update check complete. This browser has no pending update.');
  } catch (error) {
    console.warn(error);
    toast('Could not check right now. Your saved journal has not changed.');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function applyAppUpdate() {
  if (!waitingWorker || updateReloadRequested) return;
  const unfinished = pendingPhoto || handmadeImageDraft || currentRoute === 'handmade' ||
    currentRoute === 'profile' || currentRoute === 'learning';
  if (unfinished && !confirm('An activity or form is open. Finish it first to keep unfinished work, or choose OK to save completed progress and reload now.')) return;
  try {
    if(typeof flushHandmadeDraft==='function')await flushHandmadeDraft();
    await stateWriteTail;
    updateReloadRequested = true;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  } catch (error) {
    updateReloadRequested = false;
    toast('Your journal could not be saved. The update was not applied.');
    console.error(error);
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-deployment-action="check"]');
  if (button && !button.disabled) { event.preventDefault(); checkAppUpdates(); }
});
