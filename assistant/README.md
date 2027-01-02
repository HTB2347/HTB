# Anjana Assistant

A private Telegram bot that answers questions from Lekka and Bills, typed or by Telugu voice note: a party's balance, statement PDF, bills, trips, payments, godown stock and totals. It only reads.

- `Books.gs`: the look-ups. Amounts are worked out by Lekka's own `calc.js` and `statement.js`, loaded from our site, so they are what Lekka shows. The AI only chooses the look-up and writes the sentence; a figure that is in no look-up is sent back once, then marked.
- `Code.gs`: Telegram, Claude (Haiku 5.5), Sarvam voice, who may ask.
- `tests.js`: `node assistant/tests.js`, made-up entries only.

This repository is public: no key, party or entry is ever put here.

## Setting it up

1. Telegram: message `@BotFather`, `/newbot`, copy the token.
2. Claude Console: buy credit, make an API key. Sarvam: make an API key.
3. In the business Google account (the one that holds the bill PDFs and can read Lekka's database), make a new Apps Script project "Anjana Assistant" with `Code.gs`, `Books.gs` and `appsscript.json`.
4. Project settings → Script properties: `TELEGRAM_TOKEN`, `CLAUDE_KEY`, `SARVAM_KEY`, `PROJECT_ID`.
5. Deploy → New deployment → Web app, execute as me, access: anyone. Put its `/exec` address in `WEB_URL`.
6. Run `setup`, then `pairSaketh` and `pairFather`. Each prints a link that works once, for 24 hours. Only those two people get answers; anyone else gets no reply.

After changing the code: Deploy → Manage deployments → edit → New version, so the address stays the same. `checkTelegram` shows Telegram's last error. `removeEveryone` shuts everybody out at once.

Limits: 200 questions a day; voice notes up to 30 seconds (Sarvam's limit).
