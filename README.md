# Orkali (أوركالي)

Orkali is live video chat between two people, for adults in Tunisia. You press Start and meet someone. Meeting people is free. Choosing who you meet (women or men, a language, an interest) costs gems, and VIP includes every choice.

Everybody passes an 18+ check before the first call: a birth date, then a selfie with a random gesture, which a person of your team looks at. With Amazon's face check, clear cases come in by themselves. Your team decides about the rest, and can look at the clear ones again.

It is a website, at https://orkali.com. It speaks French, Arabic, Tunisian Derja and English.

## Start it on your computer (demo)

You need Node.js 22.13 or newer (https://nodejs.org). Open a terminal in this folder:

    npm install
    npm start

`npm install` is only needed the first time. Then open:

| Page | Address |
|---|---|
| First page | http://localhost:4321 |
| The app | http://localhost:4321/app |
| Admin page | http://localhost:4321/admin |

Press Ctrl+C in the terminal to stop it.

This is **demo mode**: login codes are shown on the screen, payments are pretend, and the Google, Facebook and Apple buttons open a test account. Never put demo mode on the internet.

## Try it with two people

1. Open http://localhost:4321/app in two windows, side by side. In demo mode each window or tab is its own person. Type the address in each one: a duplicated tab is the same person twice.
2. In both: sign in, give a birth date over 18, tick the two boxes, choose "Use test picture" (or your camera) and send the photo. Then answer the short questions (name, languages and so on).
3. Open the admin page in a third window, go to "Checks" and approve both people.
4. Back in the two windows, press "With camera" or "Voice only" in each. They find each other, in about ten seconds if they share no language.

You cannot try the demo from a phone: it only answers on this computer, and browsers only open the camera on `localhost` or on an https address.

## The admin page

Go to `/admin`. It asks for a key. The key is in the file `data/admin-key.txt`, which Orkali writes the first time it starts, unless you set your own with `ADMIN_KEY`. Whoever has this key can see people's emails, give gems and change prices, so share it only with your team. It works on a phone too.

- **Overview.** What happens right now, then the numbers for 7 days, 30 days, 3 months or 12 months: revenue, new accounts, active people, calls, average call, buyers, waiting time for the check, reports. The arrows compare with the same number of days just before, once Orkali has counted for that long. With very many people a long period can be up to a minute old, so that the page never holds up the calls. Every chart can be read as a table, and "Download as a table" opens in Excel.
- **Example numbers.** In demo mode only, a switch fills the page with made-up numbers, so you can see how it looks when Orkali is busy. It says so in a pink bar.
- **Checks.** The photo is next to the gesture that was asked for and the age the person gave. Compare them, then decide: approve, ask for a new photo, or close the account because the person looks under 18. Closing asks you once more, because it cannot be undone from the desk. If people reported this person before, the reasons stand in red under the name.
- **Keyboard.** Keys 1, 2 and 3 are the three decisions, in the same order. You can switch them off under the buttons.
- **People.** Search by name, by email, or by the short account number that people see on their own page. Open someone to see their purchases, their gems and how often they were reported. You can pause the account, allow a new check, open it again, and give gems (up to 1000 at a time) or VIP days (up to 90). An account that was paused because the person may be under 18 can only come back through a new check. The page never shows whom someone met or who reported them.
- **Reports.** The latest reports and the paused accounts. One "looks under 18" report, or reports from three different people, pause an account. You do not have to wait for three: when a report is serious, press "Pause this account" next to it.
- **Sales.** Today, the last 30 days, how many VIP now, and the last 500 orders, with the buyer's email and the number the payment company gave. "Download for the accountant" gives every order ever, without names.
- **Refunds.** First send the money back on the Flouci or Konnect website. Then press "Mark as refunded", which takes away the gems, or the VIP days of that purchase that are still to come. An order marked "Not delivered" was paid after the account had been deleted: send that money back too.
- **Prices.** Change a price, the gems a choice costs, the welcome gems or the free matches a day. Orkali shows the changes once more before they are live. People who have the shop open are asked to look again, so nobody pays a price they did not see.

New photos appear within 3 seconds, reports and sales within 8. While you point at a list, new things wait behind a yellow button, so nothing moves under your finger.

Photos that wait are kept encrypted in the database and survive a restart. They are erased as soon as you decide. The selfies of people Amazon let in stay for 7 days at most, see **Amazon's face check**. They are locked with the admin key: after a new key they cannot be opened, and people who were waiting are asked for a new photo.

Good to know: a photo and a typed birth date are not proof of age. If you have a doubt, do not approve.

**An adult closed as under 18 by mistake.** The admin page cannot open such an account again. If you are sure it was a mistake, open a terminal in the Orkali folder and use the person's email, or the account number from their page:

    node tools/reopen.mjs person@example.com

The person gives the birth date again and does the whole check once more. If your settings file changes `DATA_DIR`, write `node --env-file=orkali.env tools/reopen.mjs person@example.com`.

## Texts and languages

| Language | Address | Texts |
|---|---|---|
| French | `/fr` | `public/i18n/fr.json` |
| Arabic | `/ar` | `public/i18n/ar.json` |
| Derja | `/tn` | `public/i18n/tn.json` |
| English | `/en` | `public/i18n/en.json` |

Orkali picks the language from the visitor's browser, and French if it does not know.

To change a text, write a small file, for example `new.json`, with all four languages:

    { "hero_cta": { "en": "Start video chat", "fr": "Lancer le chat vidéo", "ar": "ابدأ محادثة فيديو", "tn": "ابدا الفيديو" } }

then run `node tools/texts.mjs new.json` and start Orkali again. Leave words in `{curly brackets}` as they are: Orkali puts numbers and names there.

The rules, the privacy page and the purchase terms (`/fr/rules`, `/fr/privacy`, `/fr/sales`) are in `lib/legal-rules.js`, `lib/legal-privacy.js` and `lib/legal-sales.js`. After you change what they say, also change `TERMS_VERSION` (see Settings), because Orkali writes down which version each person accepted.

## Colours

All colours are at the top of `public/style.css`. Each language that people can speak on Orkali has its own set, and the wheel and the rings change with it. The first set (`derja`) is Orkali's own: blue, pink and yellow.

- `--sea` is the ground, `--ink` the text on it, `--a` and `--b` the colours of the rings, `--btn` the main button.
- If you change a ground, check that text on it is still easy to read.
- These are pictures or separate files and do not follow by themselves: `public/look/icon.svg`, `icon-192.png`, `icon-512.png`, `apple.png` and `share.png` (the picture shown when someone sends a link), and the blue in `public/app.webmanifest`.

## Prices

Change them on the admin page, under Prices. Orkali starts with these, from `lib/config.js`, tax included. What you save on the admin page wins over that file and over the settings below.

| Product | Price |
|---|---|
| VIP 7 days / 30 days / 90 days | 9 DT / 25 DT / 60 DT |
| 50 / 180 / 550 gems | 3 DT / 9 DT / 24 DT |
| Choosing women or men, for one match | 10 gems |
| Choosing a language, or an interest, for one match | 5 gems |

These prices are a first proposal. They were never tested with buyers. If you change how many gems or days a product gives, also change its name in the texts (`pr_gems_s`, `pr_vip_week` and so on), because the number is part of the name. Older orders remember what was sold, so a refund stays right. Do not remove a product that people have bought: its name would be missing from their list.

Nothing renews by itself: people buy a number of days or gems, once.

## Settings

Put your settings in a file, for example `orkali.env`, one per line:

    DEMO=0
    SITE_URL=https://orkali.com
    TRUST_PROXY=1

and start Orkali with it:

    node --env-file=orkali.env server.js

A line with nothing after the `=` counts as no line. This file will hold your secret keys. Never send it to anyone and never put it in `public/`.

| Setting | What it does | If you leave it out |
|---|---|---|
| `DEMO` | `0` switches demo mode off. Anything else leaves it on. | on |
| `SITE_URL` | The public address | `https://orkali.com`, or this computer in demo mode |
| `PORT` | The port Orkali answers on | 4321 |
| `HOST` | Who can reach it. `127.0.0.1` means only this computer. | `127.0.0.1` |
| `TRUST_PROXY` | `1` when an https server stands in front of Orkali | off |
| `IP_HEADER` | The header in which your host writes the visitor's address, when it has one of its own. On Render: `cf-connecting-ip` | none |
| `DATABASE_URL` | A separate Postgres database, for example at Supabase. For hosts that wipe their files. Needs `ADMIN_KEY` too. | the file `data/orka.db` |
| `DATA_DIR` | Where the database file is kept | `data` |
| `ADMIN_KEY` | Your own key for the admin page. At least 20 random characters: with a shorter one Orkali does not start outside demo mode. | the key in `data/admin-key.txt` |
| `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | Cloudflare's TURN server, see "Putting it online" | none |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Amazon's face check, see "Amazon's face check" | none, and `eu-west-1` (Ireland) |
| `FACE_CHECKS_A_DAY` | How many checks Amazon may do each day. After that your team looks. | 300 |
| `ICE_SERVERS`, `FORCE_RELAY` | Another TURN server, and whether every call has to go through it | none |
| `TERMS_VERSION` | Date of the rules, privacy and purchase texts, with the hour if they change twice in a day | `2026-12-28T20:00Z` |
| `TEXTS_CHECKED` | `1` once a lawyer has read these three texts. Until then they carry a "draft" note. | off |
| `HOSTED_BY`, `INPDP_NUMBER` | Shown on the privacy page: who runs your server and in which country, and the number of your data declaration | "missing" |
| `WELCOME_GEMS` | Gems given once, after the 18+ check | 30 |
| `FREE_MATCHES` | Matches a day without VIP, when nothing is chosen. Those paid with gems do not count. 0 means no limit. | 0 |
| `FAIR_SECONDS` | Gems come back if the other person leaves sooner than this | 10 |
| `LANGUAGE_HOLD` | Seconds to look for someone who shares a language, before anyone else | 10 |
| `REMATCH_HOLD` | Seconds to look for someone new, before the same person again | 6 |
| `SHOW_ONLINE_FROM` | Below this many people, the number of people online stays hidden on the first page. Inside the app people always see the real number | 20 |

Three more numbers can only be changed inside `lib/config.js`: `REPORTS_TO_SUSPEND` (how many different people must report someone before the account is paused, 3), `INSTANT_REPORTS` (how many "looks under 18" reports of one person a day are believed at once, 5) and `RECENT_DAYS` (how long a finished call can still be reported, 14).

## Sign-in keys

You need at least one of these four. In real use a button shows only when its keys are filled in, and with none of them nobody can sign in. The return address must be typed exactly as written here.

**Google** (console.cloud.google.com, an OAuth client of type "Web application")
- Return address: `https://orkali.com/auth/google/back`
- Settings: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

**Facebook** (developers.facebook.com, an app with Facebook Login)
- Return address: `https://orkali.com/auth/facebook/back`
- Settings: `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`

**Apple** (developer.apple.com, a Services ID and a key for "Sign in with Apple")
- Return address: `https://orkali.com/auth/apple/back`
- Settings: `APPLE_CLIENT_ID` (the Services ID), `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_KEY_FILE` (where you saved the `.p8` file)

**Email code** (brevo.com)
- Settings: `BREVO_API_KEY`, `MAIL_FROM` (the address the codes come from, confirmed at Brevo)

All of this was tested with pretend companies built from their documentation, not yet with the real ones.

## Seller details

Tunisian law 2000-83, article 25, wants buyers to see who sells before they pay. Real payments stay off until the first four are filled in.

`SELLER_NAME`, `SELLER_ADDRESS`, `SELLER_PHONE`, `SELLER_EMAIL`, and `SELLER_NUMBER` for your business register number.

Write them as the public may see them: they are shown on the site.

## Payments

People pay on the page of Flouci or Konnect, so card numbers never reach Orkali. Orkali then asks the company itself whether the money arrived, and only then gives the gems or the VIP days.

| Company | Settings |
|---|---|
| Flouci | `FLOUCI_PUBLIC`, `FLOUCI_PRIVATE` |
| Konnect | `KONNECT_API_KEY`, `KONNECT_WALLET_ID`, and `KONNECT_SANDBOX=1` while you test |

With both filled in, both are offered, Flouci first. Orkali gives them its own addresses with each payment (`https://orkali.com/pay/flouci` and `https://orkali.com/pay/konnect`), so they must be able to reach the site from the internet.

What we read on their sites on 26 December 2026:

- Both ask 1.3% on Tunisian cards. Ask them to confirm, and ask about their other fees.
- Flouci needs a registered business and gives test keys once you send your business register extract. Its page says approval is not guaranteed.
- The test cards both of them publish end in 12/26. Ask for new ones.
- **We found no public answer from either of them about an adults-only video chat.** Visa puts online dating in a high-risk group that the bank must register before the first payment. Whether Orkali counts as dating is for the bank and the payment company to decide. Get their yes in writing first, and describe Orkali honestly: a wrong description can freeze your money.

The connection was tested with pretend companies only. Make one small real payment and one refund with each company before you open.

## Putting it online

### On Render, with a free database at Supabase

Both are free. Render runs Orkali, and Supabase keeps the accounts, gems, orders and reports. Render's free plan wipes its own files at every restart, so it needs the second one.

**First the database (supabase.com)**

1. Make a new project. Region: **Central EU (Frankfurt)**, next to Render. Let it generate the database password and keep that password somewhere safe.
2. Press **Connect** at the top and copy the text under **Session pooler**. The other two do not fit: the direct one does not work from Render.
3. In that text, put your password in place of `[YOUR-PASSWORD]`. This is your `DATABASE_URL`. Whoever has it can read every account, so never put it in the code, on GitHub or in a chat.

**Then Orkali (render.com)**

4. Press **New**, then **Blueprint**, and choose the GitHub repository. The file `render.yaml` holds the other settings.
5. Render asks for `DATABASE_URL`, `BREVO_API_KEY`, `MAIL_FROM`, `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`. The Brevo ones come from a brevo.com account and send the sign-in codes. The TURN ones come from Cloudflare and let calls connect on mobile networks: see "A TURN server" below. Render asks only once. On a site that already runs, add them by hand under **Environment**. The two `AWS_` ones can stay empty: see "Amazon's face check" below.
6. When it runs, open the address Render gives you, ending in `.onrender.com`. The admin key is on Render under **Environment**, as `ADMIN_KEY`.
7. For your own address, add orkali.com under **Settings**, **Custom Domains**, then add the setting `SITE_URL` with `https://orkali.com`.

Orkali makes its own tables at Supabase, in a schema called `orka` that Supabase does not show to the outside.

**How it works.** Orkali works on a quick copy and sends every change to Supabase. Nobody is told "done" before Supabase has it: sign-ups, purchases, photos for the 18+ check, what the team decides. Matches, blocks and reports made during a call follow within about a second, so a sudden crash can lose that last second. If Supabase does not answer, Orkali refuses new sign-ups and purchases until it does, and never starts with an empty list of people. Only one Orkali can use the database at a time. Never put the real `DATABASE_URL` in the Orkali on your computer. Do not change the tables by hand while Orkali runs: use the admin page.

**What free means**

- Render sleeps after 15 minutes without visitors. The next one waits about a minute.
- Render includes 5 GB of traffic a month. Without a card on file the site then stops until the next month.
- Supabase pauses a project after about a week without use and sends an email first. Press **Resume project** there to go on. Nothing is lost.
- Supabase keeps no safety copies on the free plan. Make your own, for example each week, with the program `pg_dump` from postgresql.org: `pg_dump "your DATABASE_URL" -n orka --exclude-table-data=orka.selfies --exclude-table-data=orka.passed -f orkali-backup.sql`. It leaves the selfies out, because they are erased after a few days and a copy would keep them longer. The privacy page promises a copy every day and that each one is erased after 30 days, so do that, or change the text, before you open.

Each push to GitHub starts Orkali again, which ends the calls of that moment.

We read the pages of both companies on 27 December 2026 and tested this with a real Postgres on our own computer, with sudden stops in the middle of work. We have not started it at Render and Supabase yet. Render does not say in its pages how it passes on the visitor's address. If email codes stop with "too many tries" for everybody, that setting (`IP_HEADER`) is the place to look.

To stay awake all the time, change `plan: free` to `plan: 0.5c-512mb` in `render.yaml` ($7 a month in December 2026). The database stays where it is.

### Amazon's face check

Without it, your team looks at every selfie and every profile picture. With it, Amazon Rekognition looks first and lets clear cases in. It never refuses anyone: whatever is not clear waits for you under **Checks**, with the reason.

Below that stand the people Amazon let in, with their selfies, their picture and the age it guessed. Press **All good**, ask for a new check that your team decides, or close the account of someone who looks under 18. These selfies are kept encrypted for 7 days at most and only for the last 300 people (`SELFIE_DAYS` in `lib/config.js`, the texts in `public/i18n` name the number too). After that only the profile picture is left to look at. Orkali erases them after six days, but only while it runs: when a free host sleeps for days, open the site once a day. If you take the Amazon keys away, they are all erased at the next start.

1. Make an account at https://signin.aws.amazon.com/signup?request_type=register and choose the paid plan. In December 2026 a new one starts with $100 of credit on both plans, but the free plan closes the account after six months. Do not use the newer sign-up with Google or GitHub: it chooses the region by your country, and Orkali uses Ireland. Set a budget alert under **Billing**.
2. Under **IAM**, **Users**, make a user for Orkali only, without a console password. Give it this policy and nothing else:

       {"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":["rekognition:DetectFaces","rekognition:DetectModerationLabels","rekognition:CompareFaces"],"Resource":"*"}]}

3. Make an access key for that user, and add both parts on Render under **Environment**, as `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. Orkali then says `Face check: ready.` in its log.
4. Before real people send their faces, stop Amazon from keeping images to improve its services: open **AWS Organizations**, create an organization, then **Policies**, **AI services opt-out policies**, **Opt out from all services**, and confirm.

**What it looks at.** The person follows three moves in a random order and three photos are taken. Amazon says whether the moves were made, whether it is one and the same person, how old they look, whether something is forbidden, and whether the face fits the answer woman or man. Someone comes in only when every photo looks at least 18 and about 25 or older. Younger looking adults wait for you. Anyone who was paused or reported before always waits for you, whatever Amazon says. An answer that does not seem to fit also waits for you: Amazon itself says that this guess must not decide anything.

**What it costs.** $0.001 for each look: at most $0.003 for a check, and $0.006 with a profile picture (December 2026). Each try counts as one check, also when the moves were not seen.

**What it does not do.** It is no proof of age and no proof of a live person. A good fake video or a changed app can still pass. Reports and your team stay necessary. Amazon also sells a stronger live check, Face Liveness, which would need a separate page.

**The law.** Faces are sensitive data. In Tunisia, ask the INPDP or a lawyer before you switch this on: we read that the law asks for a declaration, and for an authorisation to send data abroad.

### On your own server

1. **A server and the address.** Point orkali.com to a server with Node.js 22.13 or newer. Run one copy of Orkali only: the waiting line lives in its memory. Let the server start it again by itself after a crash or a restart.
2. **https.** Without it browsers do not open the camera. Put a web server such as Caddy in front of Orkali and keep `HOST` as it is. With Caddy the whole file is:

       orkali.com {
           reverse_proxy 127.0.0.1:4321
       }

   With another web server, make sure it also passes WebSocket connections for `/ws`, or nobody can be matched.
3. **`DEMO=0`.**
4. **`TRUST_PROXY=1`**, only when such a web server is in front. Without it Orkali thinks that all visitors are one person, and email codes stop after 30 in ten minutes.
5. **A TURN server.** It passes the video along when two phones cannot reach each other directly, which happens on mobile networks. Cloudflare has one with 1,000 GB free each month, then $0.05 per GB (December 2026). It does not stop by itself at 1,000 GB, so set a budget alert there. In the Cloudflare dashboard open Realtime, then TURN Server, create a key, and copy both parts:

       TURN_KEY_ID=...
       TURN_KEY_API_TOKEN=...

   Orkali says `Video relay: ready.` in its log when the key works. With another TURN server, use this instead, on one line:

       ICE_SERVERS=[{"urls":"turn:turn.orkali.com:3478","username":"...","credential":"..."}]

   Only calls that cannot connect directly go through it. With `FORCE_RELAY=1` all of them do, so callers never see each other's internet address, and all that traffic counts. Then no call connects when the TURN server does not work. The TURN password reaches only people who passed the 18+ check and have just been matched. It works for up to three hours, and somebody could copy it and send other traffic at your cost, so look at the numbers at Cloudflare now and then.
6. **Backups.** Everything is in `data/orka.db`: accounts, orders, gems, reports. Make a copy every day, and keep it on another machine:

       node -e "new (require('node:sqlite').DatabaseSync)('data/orka.db').exec(\"VACUUM INTO 'orkali-backup.db'\")"
       node -e "new (require('node:sqlite').DatabaseSync)('orkali-backup.db').exec('DELETE FROM selfies; DELETE FROM passed; VACUUM')"

   The second line takes the selfies out of the copy, because they are erased after a few days and a copy would keep them longer. This is safe while Orkali runs. It refuses to write over an older copy, so move that one first. To go back, stop Orkali, put the copy in place as `data/orka.db`, and start again. The copies hold personal data: lock them away.

   **Erase every copy after 30 days.** The privacy page promises this. If you ever put a copy back, delete again the accounts that were deleted after it was made.
7. **Read what Orkali prints when it starts.** It says when demo mode is on, or when payments are off and why.

Restarting Orkali disconnects everyone for a moment. Do it at a quiet hour.

## Tests

    npm test

They use pretend companies and their own empty database, never your data. Run them after every change. At the end, the line `fail` must say 0.

## Before you open: the list

This is what we found and how sure it is. It is not legal advice.

- [ ] **Address.** You own orkali.com, it points to your server, and https works.
- [ ] **Payment company.** Flouci or Konnect said yes in writing to an adults-only one-to-one live video chat. We found no public answer.
- [ ] **Registration and tax.** The business is registered and its register number is in `SELLER_NUMBER`. It is not clear whether this activity fits the auto-entrepreneur status: ask the tax office in writing.
- [ ] **Lawyer: the three texts.** A Tunisian lawyer has read the rules, the privacy page and the purchase terms. Only then set `TEXTS_CHECKED=1`, which takes the "draft" note away.
- [ ] **Personal data (INPDP).** Law 2004-63 asks for a declaration before you collect anybody's data, and for permission every time data leaves Tunisia. Your server, Brevo and the TURN server count if they are abroad. In February 2026 the authority had no members, so ask the lawyer how to file, and keep proof that you did. Then fill in `HOSTED_BY` and `INPDP_NUMBER`.
- [ ] **Telecom.** The telecom law punishes offering a telecom service without permission. Whether a website with video calls is one is not clear. Ask the regulator (INT) or the ministry in writing.
- [ ] **Connection records.** Decree-law 2022-54 makes communication providers keep connection data for at least two years. Ask the lawyer whether this is you. Orkali does not do this today: it forgets who met whom after 14 days, and it does not save internet addresses.
- [ ] **Reviewers.** Someone who reads French, Arabic and Derja is on the admin page during all opening hours. If you are few, open only in the evening.
- [ ] **A written plan for bad cases.** Everyone in Tunisia must report the sexual exploitation of a child, and violence against women once they know of it. Write down who calls whom.
- [ ] **Languages.** A native speaker has read the French, Arabic and Derja texts.
- [ ] **Real phones.** Two people on 4G, with Android and iPhone, with the TURN server on.
- [ ] **Money.** One real payment and one refund with each company.
- [ ] **Safety copy.** A backup was made, and putting it back was tried once.

## What Orkali does not do yet

- It does not find nudity by itself. Only reports and your reviewers do.
- The team shares one key. Orkali writes down what was done to an account and when, but not who on the team did it.
- It is a website, not an app in a store. Since February 2026 Apple's rules name random chat as something that does not belong in its store.
- On iPhone, Orkali opened from the home screen asks for the camera again each time. In Safari people can allow it for good.
