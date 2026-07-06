# 🌸 Meri Sakhi — Your Gentle Wellness Companion

Meri Sakhi (मेरी सखी, "my friend") is a Chrome Extension that helps you
understand your menstrual cycle, hormones, moods, and overall well-being.
It's designed to feel like a supportive friend checking in on you — not
just a period tracker.

Everything is stored **locally on your device** using the Chrome Storage
API. There is no backend, no account, and no data ever leaves your browser.

---

## ✨ Features

- **First-time setup** — tell Meri Sakhi the first day of your last period
  and your average cycle length (defaults to 28 days).
- **Dashboard** — a calming home screen with:
  - A personalized greeting based on time of day
  - Your current cycle day and a beautiful animated progress ring
  - Your current phase (Menstrual, Follicular, Ovulation, Luteal)
  - Days remaining until your next expected period
  - Today's date
- **Cycle phase education** — for each phase, see a short explanation,
  what you may commonly experience, and gentle self-care suggestions.
  *(Educational only — not medical advice. Everyone's body is different.)*
- **Mood tracker** — log today's mood with one tap using emoji buttons
  (😊 Happy, 😌 Calm, 😔 Sad, 😡 Irritated, 😴 Tired, 😰 Anxious). Your
  mood, the date, and your cycle day are saved automatically.
- **Daily wellness card** — a rotating, phase-aware motivational message.
- **Smart notifications**, powered by the Chrome Alarms + Notifications
  APIs:
  - 🌅 A morning check-in reminder
  - 💧 An afternoon hydration reminder
  - 🌷 A heads-up two days before your period is expected
- **Settings page** — update your last period date or cycle length any
  time, or reset all locally-stored data.

---

## 🛠 Tech Stack

- HTML, CSS, Vanilla JavaScript (no frameworks)
- Chrome Extension Manifest V3
- Chrome Storage API (`chrome.storage.local`)
- Chrome Notifications API
- Chrome Alarms API

---

## 📦 Folder Structure

```
Meri-Sakhi/
│
├── manifest.json        # Manifest V3 configuration
├── popup.html            # Popup UI markup (setup + dashboard)
├── popup.css              # Pastel, rounded, animated styling for the popup
├── popup.js                # Popup logic: setup flow, dashboard rendering, moods
├── background.js         # Service worker: schedules alarms & fires notifications
├── options.html           # Settings page markup
├── options.css             # Settings page styling
├── options.js               # Settings page logic (edit / reset data)
├── icons/
│   ├── 16.png
│   ├── 48.png
│   └── 128.png
├── assets/               # Reserved for future static assets
├── utils/
│   └── cycle.js           # Shared cycle-math & phase/content utilities
└── README.md
```

---

## 🚀 Installation (Load Unpacked)

1. Download or clone this `Meri-Sakhi` folder onto your computer.
2. Open Google Chrome and go to `chrome://extensions`.
3. Toggle on **Developer mode** (top-right corner).
4. Click **Load unpacked**.
5. Select the `Meri-Sakhi` folder.
6. Pin the extension from the puzzle-piece icon in your toolbar for easy
   access.
7. Click the Meri Sakhi icon and complete the quick first-time setup!

---

## 💗 A Gentle Note

Meri Sakhi provides general, educational information about typical
menstrual cycle phases. It is **not medical advice**, and it doesn't
diagnose or treat any condition. Cycles and experiences vary widely from
person to person — please talk to a healthcare provider for anything
related to your personal health.

---

## 🔮 Future Improvements

- Optional symptom tracking (cramps, headaches, bloating, etc.)
- Weekly/monthly mood history charts
- Customizable notification times
- Light/dark theme toggle
- Export/import data as a backup file
- Optional cycle predictions that improve using your logged history
- Multi-language support

---

Made with 💗 for anyone who wants a gentler way to understand their body.
