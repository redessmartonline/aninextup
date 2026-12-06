// Google Privacy & Messaging API: https://developers.google.com/funding-choices/fc-api-docs
(() => {
  const button = document.querySelector('[data-advertising-settings]');
  if (!button) return;
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push({CONSENT_API_READY: () => {
    if (typeof window.__tcfapi !== 'function') return;
    window.__tcfapi('addEventListener', 0, (data, success) => {
      button.parentElement.hidden = !(success && data && data.gdprApplies);
    });
  }});
  button.addEventListener('click', () => {
    window.googlefc.callbackQueue.push({CONSENT_API_READY: () => {
      if (typeof window.googlefc.showRevocationMessage === 'function') {
        window.googlefc.showRevocationMessage();
      }
    }});
  });
})();
