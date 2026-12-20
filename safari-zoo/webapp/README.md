# Safari Zoo Drive as a web app

The game is a plain website: everything in the `safari-zoo` folder. Open `index.html` from any web
host and it runs. It can be added to a phone or tablet home screen.

Without any set-up, every player on a device already gets their own zoo: press **👤** on the map
screen and choose **New player**. Those zoos are saved in the browser on that device.

To let anyone **sign up and keep their zoo online**, put the game on Firebase, which is part of
Google Cloud. That is what the rest of this page explains.

## What gets set up

| Piece | What it does | Where it is in this repository |
|---|---|---|
| Firebase Hosting | serves the game at `https://<project>.web.app` | `firebase.json`, `tools/build-hosting.js` |
| One Cloud Function, `api` | sign up, sign in, load, save, sign out, delete | `functions/index.js` |
| Firestore database | keeps the accounts and saved zoos, locked to everyone but the function | `firestore.rules` |

The game and the function share one web address, so there are no keys to copy anywhere.
The function and the database are in London (`europe-west2`).

## Set-up, step by step (about 15 minutes)

1. **Make the Firebase project.** Go to https://console.firebase.google.com, choose **Add project**
   and either pick your existing Google Cloud project or make a new one. Google Analytics is not
   needed: switch it off.
2. **Switch on the pay-as-you-go plan (Blaze).** Cloud Functions need it. In the Firebase console,
   bottom left, choose **Upgrade**. A small game stays inside the free allowances, but set a
   **budget alert** (for example £5) when it offers one. An alert only emails you; it does not
   stop spending.
3. **Make the database.** In the Firebase console choose **Build → Firestore Database → Create
   database**. Keep the name `(default)`, pick the location **europe-west2 (London)**, and start in
   **production mode**. The location cannot be changed later.
4. **Open Cloud Shell.** Go to https://console.cloud.google.com, pick the project, and press the
   `>_` button at the top right. This gives you a command line with the tools already installed.
5. **Get the code** into Cloud Shell:
   ```
   git clone -b claude/youthful-mayer-lejxnk https://github.com/acj6987/sebs-fun-stuff.git
   cd sebs-fun-stuff
   ```
   If the repository is private, GitHub asks you to sign in. Or download it from GitHub as a ZIP,
   upload it with Cloud Shell's **⋮ → Upload**, and `unzip` it.
6. **Send it up:**
   ```
   (cd functions && npm install)
   npx firebase-tools@latest deploy --project YOUR_PROJECT_ID
   ```
   - If it says you are not signed in, run `npx firebase-tools@latest login --no-localhost` first.
   - The first time, it switches on a few Google services and can take five minutes.
   - If it asks how many days to keep old build images, press Enter for the suggested answer.
7. **Play.** It finishes with a **Hosting URL** such as `https://YOUR_PROJECT_ID.web.app`. Open it,
   press **👤** and choose **Make an account**.

To send up a newer version of the game later: `git pull`, then the same deploy command.

### If something goes wrong

- *"Your project must be on the Blaze plan"*: step 2 is not done yet.
- *The database does not exist* or a `NOT_FOUND` for Firestore: step 3 is not done yet.
- *Could not set the function to public* / an organisation policy error: the Google account
  belongs to an organisation that blocks public web functions. An administrator has to allow
  `allUsers` for Cloud Run on this project, or use a personal Google account.
- The game opens but **Make an account** says it cannot reach the online zoo: look at
  **Functions → Logs** in the Firebase console.

## What it costs

Google's free allowances cover a small game: a few thousand sign-ins and saves a day cost nothing
or pennies. The function is limited to 5 copies running at once (`maxInstances` in
`functions/index.js`), which caps the bill even if somebody hammers the address. Prices and
allowances change, so check https://firebase.google.com/pricing.

## What is stored, and children's privacy

- An account is a **made-up username** (for example BraveOtter42), a **password** (stored only as a
  scrambled hash) and the **saved zoo**. Nothing else about the player.
- The game never asks for a real name, email, birthday, photo or location. There is no chat, no
  adverts and no tracking.
- A grown-up sum is asked before an account is made or deleted.
- **Delete online account** on the Players screen erases the account and its zoo straight away.
- Because no email is kept, a lost password cannot be recovered. Write it down.
- Nobody can read the database directly; only the function can. After 8 wrong passwords an account
  rests for 10 minutes.
- To slow down anyone making piles of accounts, at most 40 new accounts a day are allowed from one
  internet connection. For this the function keeps a scrambled form of the network address for up
  to two days. Google's own request logs also record network addresses, as on any website.
- You can see the accounts in the Firebase console under **Firestore Database → players**.

If you open the game to the public, you are the one running an online service for children. Please
read the rules where you live before you do (in the UK the ICO Children's Code, in the EU the GDPR,
in the USA COPPA) and publish a short privacy notice. This design keeps personal data to the
minimum, but it is not legal advice.

## How it was tested

The function, the database rules and the hosting set-up were tested on Google's local emulators,
including the real sign-up screen in a browser. They have **not** been run on a live Google Cloud
project yet, so the first real deploy is the last test.

## Other hosts

- **Just the game, no accounts**: put the `safari-zoo` folder on any static host (GitHub Pages,
  Netlify, Cloudflare Pages).
- **Supabase instead of Firebase**: run `schema.sql` from this folder in a Supabase project's SQL
  editor and put the project URL and the anon public key in `cloud-config.js`:
  `window.SAFARI_CLOUD={url:'https://xxxx.supabase.co',key:'eyJ...'};`
  Never put the `service_role` key in the game.
