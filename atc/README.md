# Anjana Trading Company: bill generator

Live: https://htb2347.github.io/HTB/atc/ (add it to the phone home screen as "Anjana Bills").

- `index.html`: the whole app. jsPDF is built in, so the PDF maker never fails to load.
- `apps-script/`: the Google backend. It gives invoice numbers, saves PDFs to Drive "ATC sales bills", and keeps the parties and bills in the sheet "ATC bill data". Setup steps are in `apps-script/README.md`.

Built from what went wrong in the Hanuman bill page:
- A lost reply never skips or repeats a number. Each bill has a request id, and asking again with that id returns the same number.
- Bills stay on the phone until Drive confirms them. A bill made with no internet goes to Drive by itself later, and a reply lost on the way never makes a second copy in Drive.
- Drive is saved before the PDF opens. On iPhone, the page pauses while a PDF is open.
- On phones, the PDF opens through the share sheet (WhatsApp, Files, Print), never as a `blob:` page.
- Repeat taps never make a second bill. The server is woken while the form is being filled.
- The party dropdown is shared by every phone, because the parties live in Google and not in the phone.
- Long names, addresses and descriptions are warned about before they would be cut on the PDF. The page also warns when the date isn't today, when the GSTIN looks wrong, or when the lorry no. is empty.

**Cancel a bill:** in Earlier bills, with a reason (factory rejected, or other). The record keeps its number with `cancelled: { why, on, at }`, so the number is never given again, and the PDF is saved again with CANCELLED across it (`-CANCELLED.pdf`). It goes to Google the same way as a corrected bill, so `Code.gs` did not change. "Make new bill" fills a new bill with the same lorry, goods and weight. Lekka takes a cancelled bill off its trip.
