// HT Lekka settings. These values are not secret: Firebase web keys are public by design.
// Who may open the books is decided by the database rules in Firebase (see firestore.rules), not here.
window.LEKKA_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyB4fKXksrQDWgDRUCT4RFTAfDKnkHNZSUU',
    authDomain: 'ht-lekka.firebaseapp.com',
    projectId: 'ht-lekka',
    appId: '1:1082704784838:web:d77f75d9c94891493996c7',
  },
  recaptchaKey: '6LcGMUkuAAAAAECpS6OUKcF8onvdcVhTOUXaI66c', // public site key; App Check for Gemini
  aiModel: 'gemini-3.8-flash', // reads purchase-bill photos (free tier, no billing needed)
  driveScript: 'https://script.google.com/macros/s/AKfycbzaqOqZufKBVS35BGQi-DnwksBdBs37TL_AQbjuBmsU9_O-ciA0gchFxNCfqLdlofYfkQ/exec', // Apps Script web app URL (apps-script/Code.gs) that lists our sale bills in Drive
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
