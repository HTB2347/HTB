# Anjana bills: Google setup (one time, about 5 minutes)

The app at https://htb2347.github.io/HTB/atc/ saves bills through a small Google Apps Script.
It runs in whichever Google account you set it up in. On first run it makes an "ATC sales bills" folder in that account's Drive, or uses the folder if one with that name is already there.

1. Open https://script.google.com while signed in to the Google account that should keep the bills, then tap **New project**.
2. Name it `Anjana bills`.
3. Delete everything in `Code.gs` and paste in the whole of `Code.gs` from this folder.
4. At the top, pick the function **setup**, then tap **Run**. Allow the access Google asks for (Drive and Sheets).
   This creates the sheet "ATC bill data" inside "ATC sales bills". The sheet holds the saved parties and bill 001.
5. Tap **Deploy > New deployment**. For the type, pick **Web app**. Set *Execute as* to **Me** and *Who has access* to **Anyone**. Then tap **Deploy**.
6. Copy the **Web app URL**. It ends in `/exec`. Send it to Claude, which puts it into `atc/index.html` as `API_URL`.

After a change to Code.gs: go to **Deploy > Manage deployments**, then Edit (pencil), set the version to *New version*, and Deploy. The URL stays the same.

The sheet "ATC bill data" has one row per bill or party. Don't edit it by hand while someone is making a bill.

On 23 Dec 2026 the folder was renamed in Drive to "Anjana new bills", and the closed firm's bills 001 to 004 go in "Anjana old bills". The script finds its folder by ID, so the rename needs no redeploy. Keep "ATC bill data" in "Anjana new bills".
