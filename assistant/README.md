# Anjana Assistant

A private Telegram bot that answers questions from Lekka and Bills, typed or by Telugu voice note: a party's balance, statement PDF, bills, trips, payments, godown stock and totals. It only reads. Answers are always written, never spoken.

- `Books.gs`: the look-ups. Amounts are worked out by Lekka's own `calc.js` and `statement.js`, loaded from our site, so they are what Lekka shows. The AI only chooses the look-up and writes the sentence; a figure that is in no look-up is sent back once, then marked.
- `Code.gs`: Telegram, the AI, voice, who may ask. The AI is Gemini's free plan (Google may use what is sent to it to improve its products) or, if `CLAUDE_KEY` is filled, Claude Haiku 5.5 (paid). Voice notes are heard by Gemini, or by Sarvam if `SARVAM_KEY` is filled.
- `tests.js`: `node assistant/tests.js`, made-up entries only.

This repository is public: no key, party or entry is ever put here.

## Setting it up

1. Telegram: message `@BotFather`, `/newbot`, copy the token.
2. Free: make a Gemini API key in Google AI Studio. Paid: buy credit in the Claude Console and make an API key. Sarvam key: optional.
3. In the business Google account (the one that holds the bill PDFs and can read Lekka's database), make a new Apps Script project "Anjana Assistant" with `Code.gs`, `Books.gs` and `appsscript.json`.
4. Project settings → Script properties: `TELEGRAM_TOKEN`, `GEMINI_KEY` (or `CLAUDE_KEY`), `PROJECT_ID`, and `SARVAM_KEY` if wanted.
5. Deploy → New deployment → Web app, execute as me, access: anyone. Put its `/exec` address in `WEB_URL`.
6. Run `setup`, then `pairSaketh` and `pairFather`. Each prints a link that works once, for 24 hours. Only those two people get answers; anyone else gets no reply.

After changing the code: Deploy → Manage deployments → edit → New version, so the address stays the same. `checkTelegram` shows Telegram's last error. `removeEveryone` shuts everybody out at once.

Limits: 200 questions a day; voice notes up to 30 seconds. Gemini's free plan also has its own daily limit, shown in AI Studio.

Day book and vehicles: `setupDayBook` sends yesterday's two pages (the day book, and the lorries with weights only) at once to everybody who is let in (Saketh, and the father once paired), and then every morning at about 5:00 (within 15 minutes). The timer runs the saved code, without a new deployment.
