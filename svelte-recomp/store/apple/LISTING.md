# App Store listing package (iPhone)

Ready for the day the Apple Developer account opens (paid early December 2026).
Same shape as `../play/LISTING.md`. The iPhone shell is `ios/` (Capacitor); bundle
id `com.toxicminds.recompos` (old name kept on purpose, like the Android id).
Character counts in brackets were measured when written; recount if a text changes.

## 1. Before submitting: guideline 4.2 (minimum functionality)

Apple rejects "a website in a wrapper". Reviewers switch on airplane mode. Native
parts: Apple Health weigh-ins (`Health.swift`) and the silent morning and evening
notifications (`Moments.swift`). Before the first submission:

- Done 18 Nov: the iPhone app carries the app inside it (`BUILD_TARGET=capacitor`
  build, `scripts/ios-bundled.mjs` drops the live-site address from the iPhone's
  Capacitor config), so it opens with no connection. The iPhone proof
  (`.github/workflows/phone-proof.yml`) blocks the live site before launching it
  and runs the first-run flow. Android still loads the live site.
- Done 19 Nov: the home-screen coins widget (WidgetKit, `ios/App/CoinsWidget`), small,
  medium and large, fed by `Moments.setWidget` through the app group.
- Each web change reaches iPhones with the next App Store update, not at once.

Already met: account deletion inside the app (5.1.1(v)); no third-party login, so
Sign in with Apple is not required (4.8); nothing sold, so no in-app purchase rules.

## 2. Day one (in this order; "you" = the steps only he can do)

1. **You:** a new Apple Account on `hello@slimchance.app` (account.apple.com): name,
   birthday, a phone for codes, Apple's picture puzzle, the code sent to the address.
2. **You:** developer.apple.com/programs/enroll → Individual → legal name and address
   → the agreement → pay (about €99 a year) on Apple's own page. If Apple asks for an
   ID check in its Apple Developer app, use a family iPhone or iPad, never the office
   phone. Activation can take up to 48 hours.
3. **You (clicks I point to):** Agreements: the free-apps agreement only (nothing is
   sold). EU trader status: **non-trader** (decided 11 Nov 2026, as on Play).
   Users and Access → Integrations → App Store Connect API: request access.
4. **Me:** a Team Key, role App Manager; download the `.p8` (Apple allows it once) to
   `~/.config/recompos/appstore.p8` (mode 600), and `APPSTORE_KEY_ID`,
   `APPSTORE_ISSUER_ID`, `APPLE_TEAM_ID` (Membership details) into
   `~/.config/recompos/appstore.env`. Never in the repo.
5. **Me:** `node scripts/apple-setup.mjs`: checks the key, registers
   `com.toxicminds.recompos` (HealthKit, App Groups) and
   `com.toxicminds.recompos.CoinsWidget` (App Groups), and puts the four secrets in
   the repository. The group `group.com.toxicminds.recompos` is made by Xcode's
   signing at the first archive; if that run says it's missing, add it under
   Identifiers → App Groups and tick it on both ids (without it the widget shows no coins).
6. **Me:** My Apps → New App: iOS, name **Slim Chance**, primary language English
   (U.K.), bundle id `com.toxicminds.recompos`, SKU `slimchance-ios`. Creating the
   record reserves the name (free on 12 Nov 2026).
7. **Me:** `gh workflow run testflight.yml`: the build reaches TestFlight in about
   30 minutes. Then section 6: him as an internal tester at once, friends through a
   public link after Beta App Review (about a day).

## 3. Listing text

**Name** (11/30): `Slim Chance`

**Subtitle** (28/30): `Weight loss with honest odds`

**Promotional text** (146/170):

```
Weigh in each morning and see the odds you're really losing, as ten coins. A rough food log is enough: your budget is learned from your own scale.
```

**Keywords** (96/100):

```
weight,loss,lose,calorie,counter,tracker,diet,scale,trend,food,log,protein,fasting,tdee,cut,odds
```

**Description** (2028/4000):

```
Most weight-loss apps make the scale the judge. Slim Chance makes it a witness.

Step on the scale each morning. One morning says little: water, salt and a late meal move it a kilo either way. A week of mornings says a lot. Slim Chance draws the trend through them and tells you the odds that your weight is really going your way, as ten coins: "9 in 10 it's coming off."

WHAT IT DOES
• The odds, not the daily number: your trend, and how sure it is, from your own mornings.
• When the scale goes up, it explains why from your own log: a big day of eating, a hard session, the weekday it always jumps.
• A calorie budget for the week, learned from how you actually log. Rough logging is enough: a consistent log teaches it what your days really cost.
• Today on one screen: the weigh-in, one next step, and today's plan.
• An optional AI coach that plans your next days from foods you already eat, inside your budget, never under a safe floor.
• Two calm notes a day, morning and evening. They never ring.
• Plans for the hard moments: decide now what you'll do on the Friday night that usually undoes the week.
• Keeping it off: once you reach your goal, the app switches to holding it.
• Your weigh-ins from Apple Health, so the trend starts on day one.

HOW IT TALKS TO YOU
Kindly. A kind word when you've earned it by showing up, never for what the scale did. No streaks to lose, no badges, no red numbers.

YOUR DATA
• No ads. No trackers. Nothing sold.
• Start without an account; add an email when you want it on another phone.
• Export everything or delete your account at any time, in the app.
• Stored in the EU. Apple Health is read only with your permission, and never used for advertising.
• Open source (AGPL-3.0): github.com/slimchanceapp/slimchance

FREE
Everything is free. No subscription, no in-app purchases.

Slim Chance is a tracker and a guide, not medical advice. If you have a medical condition, are pregnant or take medication that affects your weight, talk to your doctor before changing how you eat.
```

**Category:** Health & Fitness (primary), Food & Drink (secondary).

**URLs:** support `https://slimchance.app/about/` (add a contact line with
hello@slimchance.app to its "Who makes it?" answer first: Apple wants contact
details there); marketing `https://slimchance.app/about/`; privacy policy
`https://slimchance.app/privacy.html`.

**Price:** free, every country Apple serves.

## 4. App Privacy (the "nutrition label")

Data linked to the person, none used for tracking, none shared for advertising:

| Apple's type | What it is here | Purpose |
| --- | --- | --- |
| Health and Fitness | weigh-ins, food, workouts, sleep, period days (opt-in) | App Functionality |
| Photos or Videos | meal and progress photos the person takes | App Functionality |
| Contact Info: email | only once the account is saved | App Functionality |
| Identifiers: user ID | the account id | App Functionality |
| Usage Data: product interaction | first-party counts (setup steps, features used) | Analytics |
| Diagnostics: crash data | our own error table | App Functionality |

## 5. Age rating and review notes

**Age rating:** answer the questionnaire as it stands (weight loss is a health and
wellness topic; nothing else applies). The app itself asks for 18+ at setup.

**Review notes:**

```
No sign-in needed: tap "I agree", then "Start now"; a trial account starts at once. Apple Health is optional and only reads weigh-ins. The two daily notifications are silent. Everything is free; nothing is sold in the app.
```

**Screenshots:** 6.9-inch iPhone, 1290 x 2796, in this order:
`screenshot-1-today.jpg` (the odds and the scale-up explanation),
`screenshot-2-progress.jpg`, `screenshot-3-food.jpg`. Made 1 Dec 2026 by
`node scripts/store-shots.mjs <dir> apple` (a throwaway trial with four weeks of
seeded mornings, deleted afterwards; `play` makes Play's size). Train is left out
until it has a stronger picture than a new week at 0 of 3.

## 6. TestFlight

**Test information** (App Store Connect → TestFlight → Test Information):

- Feedback email: `hello@slimchance.app`
- Marketing URL: `https://slimchance.app/about/`
- Privacy policy URL: `https://slimchance.app/privacy.html`
- Sign-in required: no (the trial starts with "Start now").
- Beta App Review contact: his own name, phone and email (only Apple sees them).

**Beta app description:**

```
Slim Chance turns your morning weigh-ins into an honest trend and the odds that your weight is really coming off, explains a jump on the scale from your own log, and learns a weekly calorie budget from how you actually log. Free, no ads.
```

**What to test** (each build):

```
Weigh in a few mornings, log some food roughly, and try the home-screen widget. Tell us one thing that confused you or broke: tap Send Beta Feedback, or write to hello@slimchance.app.
```

**Groups:** internal "Team" (him, at once, no review); external "Friends" with a public
link (needs Beta App Review the first time). Testers keep a build for 90 days.

