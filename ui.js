// Page helpers shared by the whole app: fitting the screen, pop-ups,
// messages and the version number. Adapted from modes.js in Memory Games
// (https://github.com/ZekeInc/MemoryGames); the tab and timer parts were left
// out because this game has one screen and its clock moves only on actions.
(function () {
  'use strict';

  // The app's version, shown in the How to play pop-up: major.minor.
  // Major = one more for each new stage (1.0 = Pre-AI); minor = one more for
  // any other release (1.9 is followed by 1.10). Keep CACHE in sw.js the same.
  const VERSION = '3.4';
  document.querySelectorAll('.app-version').forEach((el) => { el.textContent = 'v' + VERSION; });

  // ---------- Fit the visible screen ----------

  // On phones, 100dvh can disagree with what the browser really shows (sliding
  // address bar, notch, navigation bar), which made the page scroll in Memory
  // Games. --app-h is the visible height, used by `main` in style.css.
  let appHeight = '';
  function setAppHeight() {
    const viewport = window.visualViewport;
    // Multiply by scale so pinch-zoom doesn't shrink the layout.
    const height = Math.round(viewport ? viewport.height * viewport.scale : window.innerHeight) + 'px';
    // Only on change: each change re-lays out the page.
    if (height !== appHeight) document.documentElement.style.setProperty('--app-h', appHeight = height);
    // The app always fits, so it should never sit part-way scrolled.
    if (window.scrollY) window.scrollTo(0, 0);
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  setAppHeight();
  const settle = () => { setAppHeight(); setTimeout(setAppHeight, 350); };
  window.addEventListener('load', settle);
  window.addEventListener('pageshow', settle);
  window.addEventListener('resize', setAppHeight);
  window.addEventListener('orientationchange', () => setTimeout(setAppHeight, 300));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', setAppHeight);

  // iOS Safari ignores user-scalable=no, so stop pinch-zoom here too.
  document.addEventListener('gesturestart', (event) => event.preventDefault());

  // ---------- Pop-ups ----------

  // `modal` is a .modal backdrop holding a .rules dialog. Returns
  // show(open, opener): opener is the element to refocus on close (default:
  // whatever had focus when it opened).
  // Tapping outside, Escape and the phone's back button (Android) call
  // `dismiss`; it closes the pop-up unless it returns false (for pop-ups that
  // need an answer). Opening adds a history entry so back works; closing any
  // other way takes it off again, so back with nothing open still leaves the app.
  const popups = [];

  // Each open pop-up owns one history entry. When one closes and another opens
  // straight away (an outage, then a review), history.back() would arrive
  // after the new one's pushState and close it. So closing waits a moment,
  // and a pop-up opening in that moment takes over the entry instead.
  let pendingBack = 0;
  function releaseEntry() {
    pendingBack = setTimeout(() => { pendingBack = 0; history.back(); }, 0);
  }
  function claimEntry() {
    if (pendingBack) { clearTimeout(pendingBack); pendingBack = 0; return; }
    history.pushState({ popup: true }, '');
  }

  function popup(modal, focusEl, dismiss) {
    const entry = { modal, inHistory: false, opener: null, dismiss: null };
    function show(open, opener) {
      modal.hidden = !open;
      if (open) {
        entry.opener = opener || document.activeElement;
        // Always open at the top, not wherever it was scrolled to last time.
        modal.querySelectorAll('.rules').forEach((box) => { box.scrollTop = 0; });
        (typeof focusEl === 'function' ? focusEl() : focusEl).focus();
        if (!entry.inHistory) { claimEntry(); entry.inHistory = true; }
      } else {
        if (entry.opener && document.contains(entry.opener)) entry.opener.focus();
        if (entry.inHistory) { entry.inHistory = false; releaseEntry(); }
      }
    }
    entry.dismiss = () => { if (!dismiss || dismiss() !== false) show(false); };
    modal.addEventListener('click', (event) => { if (event.target === modal) entry.dismiss(); });
    popups.push(entry);
    return show;
  }
  // The pop-up on top: the last one opened in the page that is showing.
  const topPopup = () => popups.filter((p) => !p.modal.hidden).pop();
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const open = topPopup();
    if (open) open.dismiss();
  });
  window.addEventListener('popstate', () => {
    const open = topPopup();
    if (!open || !open.inHistory) return;
    open.inHistory = false; // back already took its entry off
    open.dismiss();
    // Still open (it needs an answer): put the history entry back.
    if (!open.modal.hidden) { history.pushState({ popup: true }, ''); open.inHistory = true; }
  });

  // ---------- Small helpers ----------

  // Returns set(text, cls) for a .message line (cls: 'good' or 'bad').
  function message(el) {
    return (text, cls) => {
      el.textContent = text;
      el.className = 'message' + (cls ? ' ' + cls : '');
    };
  }

  function buzz(pattern) {
    if (navigator.vibrate) navigator.vibrate(pattern);
  }

  window.UI = { VERSION, popup, message, buzz };
})();
