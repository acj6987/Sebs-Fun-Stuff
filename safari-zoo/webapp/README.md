# Safari Zoo Drive as a web app

The game is a plain website: everything in the `safari-zoo` folder. Open `index.html` from any web
host and it runs. It can be added to a phone or tablet home screen and starts offline once it has
been opened before.

## 1. Put the game online

Any static host works. Two easy ones:

- **GitHub Pages**: in the repository settings choose Pages, pick the branch, and the game is at
  `https://<name>.github.io/<repo>/safari-zoo/`. (Private repositories need a paid GitHub plan for Pages.)
- **Netlify or Cloudflare Pages**: drag the `safari-zoo` folder onto their dashboard.

The site must be served over `https` for the home-screen install and offline start to work.

## 2. Players

Without any set-up, every player on a device already gets their own zoo: press **👤** on the map
screen and choose **New player**. These zoos are saved in the browser on that device.

## 3. Online accounts (optional)

To let players sign up and keep their zoo online:

1. Make a free project at https://supabase.com.
2. Open the project's **SQL editor**, paste in all of `schema.sql` from this folder and run it.
3. In **Project settings → API** copy the **Project URL** and the **anon public** key.
4. Paste both into `cloud-config.js`:
   `window.SAFARI_CLOUD={url:'https://xxxx.supabase.co',key:'eyJ...'};`
5. Upload the site again. The Players screen now shows **Make an account**.

The anon key is designed to be public. Never put the `service_role` key in the game.

## What is stored, and children's privacy

- An account is a **made-up username** (for example BraveOtter42), a **password** (stored only as a
  scrambled hash) and the **saved zoo**. Nothing else.
- The game never asks for a real name, email, birthday, photo or location. There is no chat, no
  adverts and no tracking.
- A grown-up sum is asked before an account is made or deleted.
- **Delete online account** on the Players screen removes the account and its zoo straight away.
- Because no email is kept, a lost password cannot be recovered. Write it down.
- The database tables cannot be read directly. The game can only call the sign-up, sign-in, load,
  save and delete functions in `schema.sql`. After 8 wrong passwords an account rests for 10 minutes.

If you open the game to the public, you are the one running an online service for children. Please
read the rules where you live before you do (in the UK the ICO Children's Code, in the EU the GDPR,
in the USA COPPA), publish a short privacy notice, and choose a Supabase region near your players.
This design keeps personal data to the minimum, but it is not legal advice.
