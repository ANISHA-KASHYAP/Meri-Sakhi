/**
 * background.js
 * -----------------------------------------------------------------------
 * Manifest V3 service worker. Responsible for:
 *  - Scheduling recurring daily alarms (morning check-in, hydration
 *    reminder, and a period-approaching check).
 *  - Firing Chrome notifications when those alarms trigger.
 *  - Re-scheduling alarms whenever the popup tells us cycle data changed.
 * -----------------------------------------------------------------------
 */

import { getDaysUntilNextPeriod } from "./utils/cycle.js";

// Alarm names
const ALARM_MORNING = "meri-sakhi-morning-checkin";
const ALARM_HYDRATION = "meri-sakhi-hydration-reminder";
const ALARM_PERIOD_CHECK = "meri-sakhi-period-check";

// Local hours (24h) at which the daily alarms should fire
const MORNING_HOUR = 8; // 8:00 AM
const HYDRATION_HOUR = 15; // 3:00 PM
const PERIOD_CHECK_HOUR = 9; // 9:00 AM (checks daily, only notifies at 2 days out)

const ONE_DAY_MINUTES = 24 * 60;

// ------------------------------- Lifecycle -------------------------------
chrome.runtime.onInstalled.addListener(() => {
  scheduleAllAlarms();
});

chrome.runtime.onStartup.addListener(() => {
  scheduleAllAlarms();
});

// Allow the popup to ask us to reschedule (e.g. right after first-time setup,
// or after the user updates their cycle info in Settings).
chrome.runtime.onMessage.addListener((message) => {
  if (message && message.type === "RESCHEDULE_ALARMS") {
    scheduleAllAlarms();
  }
});

// ------------------------------- Scheduling -------------------------------

/**
 * Compute the next Date (today or tomorrow) at which a given local hour
 * next occurs.
 * @param {number} hour - 0-23
 * @returns {Date}
 */
function nextOccurrenceOf(hour) {
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

function scheduleAllAlarms() {
  chrome.alarms.create(ALARM_MORNING, {
    when: nextOccurrenceOf(MORNING_HOUR).getTime(),
    periodInMinutes: ONE_DAY_MINUTES,
  });

  chrome.alarms.create(ALARM_HYDRATION, {
    when: nextOccurrenceOf(HYDRATION_HOUR).getTime(),
    periodInMinutes: ONE_DAY_MINUTES,
  });

  chrome.alarms.create(ALARM_PERIOD_CHECK, {
    when: nextOccurrenceOf(PERIOD_CHECK_HOUR).getTime(),
    periodInMinutes: ONE_DAY_MINUTES,
  });
}

// ------------------------------- Alarm handling -------------------------------
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_MORNING) {
    notify(
      "morning-checkin",
      "Good Morning 🌸",
      "Take a moment to check in with yourself today."
    );
  } else if (alarm.name === ALARM_HYDRATION) {
    notify("hydration-reminder", "Stay Hydrated 💧", "Stay hydrated today 💧");
  } else if (alarm.name === ALARM_PERIOD_CHECK) {
    await maybeNotifyUpcomingPeriod();
  }
});

/**
 * Check stored cycle data and fire a notification if the next expected
 * period is exactly two days away.
 */
async function maybeNotifyUpcomingPeriod() {
  const data = await chrome.storage.local.get(["lastPeriodDate", "cycleLength"]);
  if (!data.lastPeriodDate || !data.cycleLength) return;

  const daysUntil = getDaysUntilNextPeriod(data.lastPeriodDate, data.cycleLength, new Date());

  if (daysUntil === 2) {
    notify(
      "period-upcoming",
      "Heads Up 🌷",
      "Your period may begin in about two days. Consider carrying menstrual products if needed."
    );
  }
}

/**
 * Create a basic Chrome notification.
 * @param {string} id
 * @param {string} title
 * @param {string} message
 */
function notify(id, title, message) {
  chrome.notifications.create(id, {
    type: "basic",
    iconUrl: "icons/128.png",
    title,
    message,
    priority: 1,
  });
}
