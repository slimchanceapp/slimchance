# Google Play listing package

Everything the Play Console asks for, in the order it asks, for Slim Chance
(`app.slimchance`). Answers are taken from the code and the privacy page
(2026-10-31); change them here first when the app changes, then in the Console.

Images in this folder: `feature-graphic.jpg` (1024x500), five phone
screenshots (1080x1920), and the icon at `../play-icon-512.png`. All are
opaque JPEG/PNG, as Play requires.

## 1. Main store listing (Grow users → Store presence → Main store listing)

**App name** (24/30)

```
Slim Chance: Weight Loss
```

**Short description** (79/80)

```
The odds you're really losing weight, from your own scale and a rough food log.
```

**Full description** (2616/4000)

```
Most weight-loss apps make the scale the judge. Slim Chance makes it a witness.

Step on the scale each morning. One morning says little: water, salt and a late meal move it a kilo either way. A week of mornings says a lot. Slim Chance draws the trend through them and tells you the odds that your weight is really going your way, as ten coins: "9 in 10 it's coming off."

WHAT IT DOES
• The odds, not the daily number: your trend, and how sure it is, from your own mornings.
• When the scale goes up, it explains why from your own log: a big day of eating, a hard session, the weekday it always jumps.
• A calorie budget for the week, learned from how you actually log. Rough logging is enough: a consistent log teaches it what your days really cost. One big meal costs something from the rest of the week; it doesn't break the week.
• Today on one screen: the weigh-in, one next step, and today's plan.
• An optional AI coach that plans your next days from foods you already eat, inside your budget, and arranges your own training sessions over the week: never under a safe floor, never a hard day to "pay back" an earlier one, never an exercise you don't do.
• Training that counts what your watch saw: gym sessions, walks and sport from Health Connect count as training days, even when you didn't type a set.
• Getting fitter: resting heart rate, steps and training, beside the weight.
• Two calm notes a day: a morning one when you first unlock your phone, and an evening one. They never ring or wake you.
• Plans for the hard moments: decide now what you'll do on the Friday night that usually undoes the week.
• Keeping it off: once you reach your goal, the app switches to holding it, with a ceiling a kilo above.
• Bring your weight history from another app, and the trend starts on day one.

HOW IT TALKS TO YOU
Kindly. A kind word when you've earned it by showing up, never for what the scale did. No streaks to lose, no badges, no red numbers.

YOUR DATA
• No ads. No trackers. Nothing sold.
• Start without an account; add an email when you want it on another phone.
• Export everything (JSON or a spreadsheet) or delete your account at any time, in the app.
• Stored in the EU. Health Connect data is read only with your permission.
• Open source (AGPL-3.0): github.com/slimchanceapp/slimchance

FREE
Everything is free: the odds, the trend, the budget, food, training, the coach, the notes, import and export. No subscription, no in-app purchases.

Slim Chance is a tracker and a guide, not medical advice. If you have a medical condition, are pregnant or take medication that affects your weight, talk to your doctor before changing how you eat.
```

**Graphics:** app icon `../play-icon-512.png`; feature graphic
`feature-graphic.jpg`; phone screenshots, in this order:
`screenshot-1-today.jpg`, `screenshot-2-scale-up.jpg`,
`screenshot-3-progress.jpg`, `screenshot-4-food.jpg`,
`screenshot-5-train.jpg` (Deep theme, remade 2026-11-11 from a throwaway trial). No tablet screenshots needed for a phone app.

## 2. Store settings

- **App category:** Health & Fitness
- **Tags:** the closest to weight loss, calorie counter, fitness tracker (up to five)
- **Email:** `hello@slimchance.app`
- **Website:** `https://slimchance.app/about/`
- **Phone:** leave empty

## 3. App content (Policy → App content)

- **Privacy policy:** `https://slimchance.app/privacy.html`
- **App access:** All functionality is available without any access restrictions (a trial needs no login).
- **Ads:** No, my app does not contain ads.
- **Content rating:** category for utility / productivity / other apps. Answer **No** to every
  question: violence, fear, sexual content, language, drugs, alcohol or tobacco, gambling
  (the odds are a probability, not betting), users interacting or sharing content, sharing
  location with other users, buying digital goods. Expect PEGI 3 / Everyone.
- **Target audience:** 18 and over only.
- **News app:** No. **Government app:** No. **Financial features:** none.
- **Health apps:** yes, health and fitness only: activity and fitness; nutrition and
  weight management; period tracking (period-aware weight); sleep management. Nothing
  under Medical: a personal developer account may not publish medical features (Play
  rejected the first submission on 2026-11-11 for declaring medication and treatment
  management and rehabilitation; the GLP-1 companion and the Back Rebuild offer left
  the app). It is not a medical device.

### Data safety

**Overview**
- Collects or shares required user data types: **Yes**
- All user data encrypted in transit: **Yes**
- Account creation: **username and password** (email and password); people can also start
  without an account (a trial on the device).
- Delete account URL: `https://slimchance.app/privacy.html#delete`
- Users can ask to delete some of their data without deleting the account: **Yes** (any
  entry can be deleted in the app)

**Data types.** Shared with third parties: **none** for every type. The AI, food and weather
services (Google's Gemini, Gemma on Cloudflare, Kilo's gateway, Pollinations, USDA FoodData
Central, Open-Meteo) only process a request on Slim Chance's behalf, which is not sharing in Play's terms; the privacy page names each.

| Category | Data type | What it is in Slim Chance | Required? | Ephemeral? | Purposes |
|---|---|---|---|---|---|
| Personal info | Email address | to keep the account on another phone | Optional | No | Account management |
| Personal info | User IDs | the account's internal id | Required | No | Account management, App functionality |
| Personal info | Other info | sex, year of birth, height (for the calorie budget) | Required | No | App functionality |
| Health and fitness | Fitness info | weight, food and nutrition, workouts, steps, heart rate, sleep, distance, calories burned | Required | No | App functionality |
| Health and fitness | Health info | period start, body fat | Optional | No | App functionality |
| Photos and videos | Photos | progress photos (kept); food and body-fat photos (sent for an estimate, not kept) | Optional | No | App functionality |
| Location | Approximate location | rounded to about a kilometre, for the morning weather; not stored | Optional | **Yes** | App functionality |
| App activity | App interactions | the days the app was opened, setup steps reached, one-tap answers, the link tag | Required | No | Analytics |
| App activity | Other user-generated content | notes to the coach, words in the weekly check-in, written plans | Optional | No | App functionality |
| App info and performance | Crash logs, Diagnostics | a short error report when something breaks | Required | No | Analytics |

Not collected: name, address, phone, contacts, messages, calendar, audio, files, web
browsing, financial info, device or advertising IDs (no push service, no ad SDK).

### Health Connect (App content → Health Connect)

Background reading: **No**. Each permission and what it is for:

| Permission | Why Slim Chance needs it |
|---|---|
| Read weight | Weigh-ins from a smart scale's app become the morning weigh-ins the trend is drawn from. |
| Write weight | Weigh-ins typed in Slim Chance are saved to Health Connect, so other apps the person uses see them. |
| Read steps | Daily steps show on Today and in the weekly review, and are one of the "Getting fitter" signs. |
| Read exercise | Workouts a watch records (a gym session recorded as "Overall fitness") count as training days, so people who train with only a watch get credit. |
| Write exercise | Workouts logged by hand in Slim Chance are saved to Health Connect, so the history agrees across apps. |
| Read heart rate | The average heart rate of a workout shows with that session on Train, as its effort. |
| Read resting heart rate | The resting heart rate trend is one of the "Getting fitter" signs. |
| Read heart rate variability | Heart rate variability against the person's own baseline is part of the morning recovery read. |
| Read sleep | Last night's sleep is part of the morning recovery read and the morning note. |
| Read active calories burned, Read total calories burned | The calories a watch records for a workout show with that session on Train (active, or total where a watch reports only that). |
| Read distance | The distance of walks and runs a watch records shows with each session. |

## 4. Closed test (Test and release → Testing → Closed testing)

1. Create the track (or use "Alpha"). **Countries:** all available.
2. **Testers:** Google Groups, `slimchance-testers@googlegroups.com` (anyone joins at
   groups.google.com/g/slimchance-testers). **Feedback:** `hello@slimchance.app`.
3. **Create release:** when asked about app signing, choose **Use a Google-generated key**
   (Play App Signing). The bundle is signed with our upload key, which stays on the laptop
   and in GitHub's secrets.
4. Upload `slimchance-play.aab` (build 21, version 2.6; CI artifact `slimchance-play-aab`, a copy
   at `~/Downloads/slimchance-play/slimchance-play-build21.aab`). Release name: `21 (2.6)`.
   Release notes:
   ```
   The first test build. Thank you for trying it: hello@slimchance.app reaches the person who builds it.
   ```
5. Review the release, then **Start rollout to Closed testing**. Google reviews it; with a
   new account that can take a few days, alongside the identity check.
6. The 14 days start when 12 testers have opted in through the test link.

## 5. Production access (Dashboard → Apply for production, after 14 days with 12 testers)

Google asks these once the closed test has had 12 opted-in testers for 14 days in a row.
Answer from what happened, never from hope: fill the `[on the day]` parts from the Numbers
page (Play test: opened, set up, weighed in, came back) and from the feedback that arrived.
Most testers are friends without a weight goal, so they test setup, logging, the widget and
the notes, not a whole cut: say so rather than dress it up.

**How easy was it to recruit testers?** Difficult. (True: public tester threads hid our posts,
and strangers rarely install a test build.)

**Describe the engagement you received from testers during your closed test.**

```
[on the day: N] testers opted in through our Google Group; [on the day: X] opened the app, [Y] finished setup and weighed in, and [Z] came back on another day. Most testers had no weight goal of their own, so they used it to try setup, the morning weigh-in, food logging, the home-screen widget and the two daily notes on their own phones (Pixel, Samsung, OnePlus and others). The developer used it every morning through the whole test, with a scale and a watch, as a real user.
```

**Summary of the feedback, and how you collected it.**

```
Feedback came by email (hello@slimchance.app, shown in the test listing), by direct messages, and from in-app counts of which screens and buttons were used (no third-party trackers). Main points: moving between the four tabs felt slower than other apps (we added swiping); a workout sheet sometimes opened off screen; the coach's week plan ignored the days a tester plays sport; exercises in a plan could not be changed; a new tester saw "Item not found" for a few hours after opting in (Google catching up, not the app). [on the day: add what testers sent this week.]
```

**Who is the intended audience?**

```
Adults trying to lose weight on their own, without a coach or a group, who weigh themselves in the morning and want an honest read of whether it is working. It is not for children, and it is not a medical device.
```

**How does your app provide value to users?**

```
One morning on the scale says little: water and salt move it a kilo either way, and that noise makes people quit. Slim Chance turns a week of mornings into a trend and the odds that weight is really coming off, explains a jump from the person's own log, and sets a weekly calorie budget learned from how they actually log, so rough logging is enough. Two quiet notes a day, a widget and watch data keep it going without alarms.
```

**Expected installs in the first year:** the lowest range offered.

**What changes did you make based on what you learned during the closed test?**

```
Seven releases during the test (builds 21 to 25 on Play, the rest delivered to the same app): a home-screen widget with the odds as coins; fixes for five places new people got stuck in the first hour; asking for watch data and for the morning note in plain sight; food search in the person's own language and shops; signing out on one device no longer signs out every device; swiping between tabs; workout sheets that always open on screen; a coach week plan that keeps a tester's sport on its day; and editing a plan's exercises, by hand or by asking the coach.
```

**How did you decide the app is ready for production?**

```
Every change runs a full check suite (over 450 checks) before it can ship, plus a type check and a build; each release is checked live after deploy and rolled back automatically if a page fails. The app has run daily for months for its developer, with no crash reports in Play's Android vitals during the test [on the day: confirm in Android vitals]. Data stays the user's: they can export or delete everything in the app.
```
