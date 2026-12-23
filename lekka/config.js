// Anjana Lekka settings. These values are not secret: Firebase web keys are public by design.
// Who may open the books is decided by the database rules in Firebase (see firestore.rules), not here.
window.LEKKA_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyB4fKXksrQDWgDRUCT4RFTAfDKnkHNZSUU',
    authDomain: 'ht-lekka.firebaseapp.com',
    projectId: 'ht-lekka',
    appId: '1:1082704784838:web:d77f75d9c94891493996c7',
  },
  recaptchaKey: '6LcGMUkuAAAAAECpS6OUKcF8onvdcVhTOUXaI66c', // public site key; App Check (only our site can use the database)
  driveScript: 'https://script.google.com/macros/s/AKfycbzaqOqZufKBVS35BGQi-DnwksBdBs37TL_AQbjuBmsU9_O-ciA0gchFxNCfqLdlofYfkQ/exec', // Apps Script web app URL (apps-script/Code.gs) that lists our sale bills in Drive
  anjanaBills: { url: 'https://script.google.com/macros/s/AKfycbyDvSwS3inZiZKmlcixBHAiTW4kcrlttG5Dfa11ozYVx8TLmmdXIpIYao9kMl3CijET/exec', key: 'anjana' }, // the Anjana Bills app's server: same address and key as in atc/index.html
};
// Safari remembers a tab icon by page address and kept showing the old HT Lekka one. A changed address
// (same page, no reload) makes it look the icon up again. Raise the number if the tab icon ever changes.
if (new URLSearchParams(location.search).get('icon') !== '2') history.replaceState(history.state, '', location.pathname + '?icon=2' + location.hash);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
