# Putting Windage on the Play Store and App Store

Everything here is ready for when you want to pay the store fees. Nothing has been submitted.

## What's already done

- **Store mode in the app.** When Windage is opened from the Play Store app (start address `https://windagejournal.com/?source=play`), it hides the Gumroad buy buttons. People can still sign in, activate a license key, and redeem giveaway codes. On the website nothing changes.
- **Store images** (in `store-assets.zip`):
  - `play-icon-512.png`: app icon, 512 × 512
  - `play-feature-graphic.png`: banner, 1024 × 500
  - `play-screenshot-1.png` to `-4.png`: phone screenshots, 1080 × 1920
- **Privacy policy** for the listing: `https://windagejournal.com/privacy.html`
- **Support email**: support@windagejournal.com

## Google Play (do this first)

**Cost:** $25 once for a Google Play developer account.

1. **Make the developer account** at play.google.com/console. Choose a *personal* account in your name. Google checks your ID.
2. **Build the app package** at **pwabuilder.com**:
   - Enter `https://windagejournal.com` and click **Package for stores → Android → Generate package**.
   - In **Options**, set:
     - Package ID: `com.windagejournal.app`
     - App name: `Windage` (short name `Windage`)
     - **Start URL: `/?source=play`** (this turns on store mode)
     - Theme and background colour: `#0f1220`
   - Download the zip. **Keep the signing key file and its passwords somewhere safe.** You need them for every update, forever.
3. **Prove you own the website.** The zip has an `assetlinks.json` file. It must be at `https://windagejournal.com/.well-known/assetlinks.json`:
   - In GitHub, click **Add file → Create new file**, name it `.nojekyll` (empty), commit. This lets GitHub serve the `.well-known` folder.
   - Then **Add file → Create new file**, name it `.well-known/assetlinks.json`, paste the contents, commit.
   - Without this, the app shows a browser address bar at the top.
4. **Create the app in Play Console**, upload the `.aab` file from the zip, and fill in the listing with the text below.
5. **Testing first.** New personal developer accounts must run a closed test with a group of testers (currently at least 12 people for 14 days) before they can publish to everyone. Your Discord is perfect for this.

### Listing text

**App name:** Windage: Trading Journal

**Short description (80 characters max):**
Trading journal with a coach that catches your mistakes and fixes your stops.

**Full description:**
Windage is the trading journal that tells you what's actually costing you money.

Log trades in seconds or import them from your broker. Windage works for futures, stocks, options, forex, crypto and commodities, from day trades to long-term holds.

WHAT YOU GET
• Coach: reads your trade notes and catches the mistakes you keep repeating, and shows what each one has cost you
• Stop advice: compares the stops that got hit with your winners and tells you where they belong
• Psychology clinic: see how tilt, FOMO, revenge trades and overtrading hit your P&L, with a reset routine for each
• Playbook: every setup ranked by real results
• Prop-firm tracking: balance, drawdown room and target for Apex, Topstep and more
• Daily journal, share cards, CSV import and Excel export
• Syncs across your phone and computer, and works offline

Trade the plan, not the feeling.

**Category:** Finance
**Tags:** trading journal, day trading, futures, prop firm, forex

### Play Console forms (suggested answers)

- **Data safety:** collects email address (account), name (optional), and user content (trades, notes, screenshots). All encrypted in transit. Not sold or shared for ads. Users can delete their account and data in Settings.
- **Ads:** no ads.
- **Target audience:** 18 and over.
- **Content rating:** no violence, gambling, or user-to-user chat. Note: trading isn't gambling, and Windage doesn't place trades.
- **Financial features declaration:** Windage is a journal. It doesn't hold money, give investment advice, or execute trades.

### Payments on Google Play

Google's rules on selling subscriptions inside an app are changing country by country in 2026. Store mode keeps you safe everywhere: the app doesn't sell anything, so no Google billing is needed. People buy on windagejournal.com, then sign in on the app.

The catch is that a brand-new user who finds Windage on the Play Store can sign up but can't start the free month inside the app. Before going live, pick one:
- **Keep it as is.** The Play Store app is for people who already use Windage on the web. Simplest.
- **Add Google Play Billing.** Google's fee on subscriptions is about 10%, close to Gumroad's. This needs a native Android build, which is more work.
- **Link out to the website** in countries where Google now allows it. Rules differ by country, so check Play Console first.

## Apple App Store (later)

**Cost:** $99 per year for the Apple Developer Program, plus a Mac (or a paid cloud build service) to build the app.

- PWABuilder can make an iOS package too, but Apple often rejects apps that are just a website in a wrapper. Windage has enough app-like features (offline, sign-in, a real tool) to have a chance, but plan for a rejection or two.
- Apple's rules on outside payments are stricter than Google's in most countries. The same store mode would apply: no buy buttons in the app.
- Until then, iPhone users can install Windage from Safari: Share → Add to Home Screen. It works like an app.

## Recommended order

1. Grow on the website and Discord first, with giveaway codes and affiliates.
2. When you have about 20 to 50 active users, do Google Play. Use Discord members as your closed testers.
3. Do Apple after that, once Play has reviews.
