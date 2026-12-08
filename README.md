# Stat Climber: Simple Fitness

The Google Play version of Workout Window. The original Workout Window web app
lives in its own repo (`workout-window`) and is not affected by this one.

## What's here

- `www/`: the app (plain HTML, CSS and JavaScript, no build step)
  - `presets.js`: starter plans (3 free, 6 Pro)
  - `app.js`: first-run setup, Home, Progress, Settings, Pro gating, reminders
  - `privacy.html`: draft privacy policy
- `android/`: the Capacitor Android project
- `capacitor.config.json`: app id `app.statclimber`

## Try it in a browser

```
python3 -m http.server 8080 -d www
```

Then open http://localhost:8080 at phone size. "Preview Pro (testing only)" at the
bottom of Settings unlocks Pro without paying. Reminders only work in the Android app.

## Build the Android app

Needs Node 24+, Java 21 and the Android SDK (Android Studio installs it).

```
npm ci
npx cap sync android
npx cap open android      # then Run in Android Studio, or:
cd android && ./gradlew assembleDebug
```

Every push also builds a debug APK in GitHub Actions
(workflow "Stat Climber Android build"); download it from the run's artifacts.

## Not done yet

- Google Play Billing (paywall buttons show a placeholder message)
- Accounts and cloud backup
- Launcher icon and splash in the Android project (still Capacitor defaults)
- Level-up coach, Seasons, monthly recap, Health Connect, widgets
