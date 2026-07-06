/**
 * utils/cycle.js
 * -----------------------------------------------------------------------
 * Shared, framework-free utility functions for menstrual cycle math.
 * Used by both popup.js and background.js (imported as an ES module).
 *
 * IMPORTANT: All information here is EDUCATIONAL ONLY and is not medical
 * advice. Every person's cycle and experience is different.
 * -----------------------------------------------------------------------
 */

// Number of milliseconds in one day - used throughout for date math.
export const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Strip the time portion off a Date so day-based math is never thrown off
 * by hours/minutes/timezones shifting a calculation by a day.
 * @param {Date} date
 * @returns {Date} a new Date set to local midnight
 */
export function toMidnight(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Number of whole days between two dates (b - a).
 * @param {Date} a
 * @param {Date} b
 * @returns {number}
 */
export function daysBetween(a, b) {
  const diff = toMidnight(b).getTime() - toMidnight(a).getTime();
  return Math.round(diff / MS_PER_DAY);
}

/**
 * Given the first day of the last period and the average cycle length,
 * calculate the user's current cycle day (1-indexed).
 *
 * If more than one full cycle has elapsed since the stored last period
 * date, this "rolls forward" so the cycle day always stays within
 * 1..cycleLength, and also returns how many cycles have passed so the
 * caller can keep the stored start date reasonably fresh.
 *
 * @param {string|Date} lastPeriodDate - ISO date string or Date object
 * @param {number} cycleLength - average cycle length in days
 * @param {Date} [today] - defaults to now, injectable for testing
 * @returns {{cycleDay: number, cyclesElapsed: number, effectiveStart: Date}}
 */
export function getCurrentCycleDay(lastPeriodDate, cycleLength, today = new Date()) {
  const start = toMidnight(new Date(lastPeriodDate));
  const now = toMidnight(today);
  const totalDaysSinceStart = daysBetween(start, now);

  // How many full cycles have elapsed (could be 0 if we're still in cycle 1)
  const cyclesElapsed = Math.floor(totalDaysSinceStart / cycleLength);

  // Cycle day counting starts at 1 on the first day of the period
  const cycleDay = (totalDaysSinceStart % cycleLength) + 1;

  // The "effective" start of the CURRENT cycle (used for phase calculations)
  const effectiveStart = new Date(start);
  effectiveStart.setDate(effectiveStart.getDate() + cyclesElapsed * cycleLength);

  return { cycleDay, cyclesElapsed, effectiveStart };
}

/**
 * Determine how many days remain until the next expected period begins.
 * @param {string|Date} lastPeriodDate
 * @param {number} cycleLength
 * @param {Date} [today]
 * @returns {number} days remaining (0 means expected today)
 */
export function getDaysUntilNextPeriod(lastPeriodDate, cycleLength, today = new Date()) {
  const { cycleDay } = getCurrentCycleDay(lastPeriodDate, cycleLength, today);
  const remaining = cycleLength - cycleDay + 1;
  // Guard against negative values due to edge cases
  return remaining < 0 ? 0 : remaining;
}

/**
 * Get the Date object representing the next expected period start.
 * @param {string|Date} lastPeriodDate
 * @param {number} cycleLength
 * @param {Date} [today]
 * @returns {Date}
 */
export function getNextPeriodDate(lastPeriodDate, cycleLength, today = new Date()) {
  const daysLeft = getDaysUntilNextPeriod(lastPeriodDate, cycleLength, today);
  const next = toMidnight(today);
  next.setDate(next.getDate() + daysLeft);
  return next;
}

/**
 * Determine the current phase of the cycle based on cycle day.
 * These ranges are general estimates for a typical ~28 day cycle and are
 * scaled proportionally to the user's actual average cycle length.
 *
 * Typical proportions (out of a 28-day cycle):
 *  - Menstrual:   Day 1 - 5   (~18%)
 *  - Follicular:  Day 6 - 13  (~29%, overlaps early with menstrual phase)
 *  - Ovulation:   Day 14 - 16 (~11%)
 *  - Luteal:      Day 17 - 28 (~42%)
 *
 * @param {number} cycleDay
 * @param {number} cycleLength
 * @returns {{ key: string, name: string }}
 */
export function getPhase(cycleDay, cycleLength) {
  // Scale the classic 28-day boundaries to the user's own cycle length
  const menstrualEnd = Math.max(3, Math.round((5 / 28) * cycleLength));
  const follicularEnd = Math.max(menstrualEnd + 1, Math.round((13 / 28) * cycleLength));
  const ovulationEnd = Math.max(follicularEnd + 1, Math.round((16 / 28) * cycleLength));

  if (cycleDay <= menstrualEnd) {
    return { key: "menstrual", name: "Menstrual Phase" };
  } else if (cycleDay <= follicularEnd) {
    return { key: "follicular", name: "Follicular Phase" };
  } else if (cycleDay <= ovulationEnd) {
    return { key: "ovulation", name: "Ovulation Phase" };
  } else {
    return { key: "luteal", name: "Luteal Phase" };
  }
}

/**
 * Static educational content describing each phase.
 * NOTE: This is general educational information only, not medical advice.
 * Individual experiences vary widely from person to person.
 */
export const PHASE_INFO = {
  menstrual: {
    name: "Menstrual Phase",
    emoji: "🩷",
    description:
      "Your period is here. The uterine lining is shedding, and hormone levels (estrogen and progesterone) are at their lowest.",
    mayExperience: ["Cramping or lower back pain", "Lower energy levels", "A desire to rest and slow down"],
    selfCare: ["Rest when you can", "Stay hydrated", "Eat iron-rich foods like leafy greens or lentils", "Use a warm compress for cramps"],
  },
  follicular: {
    name: "Follicular Phase",
    emoji: "🌱",
    description:
      "Your body is preparing an egg for release. Estrogen begins to rise, which often brings a boost in energy and mood.",
    mayExperience: ["Higher motivation and energy", "Improved focus and mood", "Increased sociability"],
    selfCare: ["Great time to start new projects or study", "Try a new workout or activity", "Plan ahead while your energy is up"],
  },
  ovulation: {
    name: "Ovulation Phase",
    emoji: "✨",
    description:
      "An egg is released from the ovary. Estrogen peaks and many people feel their most confident and energetic during this window.",
    mayExperience: ["High confidence", "Peak energy", "Stronger social and communication skills"],
    selfCare: ["Good time for presentations or important conversations", "Enjoy social activities", "Stay hydrated and active"],
  },
  luteal: {
    name: "Luteal Phase",
    emoji: "🌙",
    description:
      "Progesterone rises after ovulation and later falls if pregnancy doesn't occur, which can bring on PMS-like symptoms for some.",
    mayExperience: ["Mood fluctuations", "Fatigue or lower energy", "Food cravings", "Trouble sleeping"],
    selfCare: ["Prioritize sleep", "Be kind and patient with yourself", "Gentle movement like walking or yoga", "Reduce caffeine if it affects your sleep"],
  },
};

/**
 * Rotating motivational wellness messages, grouped by phase key.
 * A message is chosen based on the current day so it changes daily
 * but stays consistent throughout a single day.
 */
export const WELLNESS_MESSAGES = {
  menstrual: [
    "You've been doing your best. It's okay to slow down today.",
    "Rest is productive too. Be gentle with yourself.",
    "Your body is doing important work. Honor what it needs.",
  ],
  follicular: [
    "Your energy may be higher today. Consider tackling something challenging.",
    "This is a great window for fresh starts. What will you begin today?",
    "You're building momentum. Keep going at your own pace.",
  ],
  ovulation: [
    "You might be feeling especially confident today. Own it.",
    "Great day to connect with others and share your ideas.",
    "Your energy is glowing right now. Make the most of it.",
  ],
  luteal: [
    "You deserve kindness from yourself too.",
    "If today feels heavier, that's okay. Small steps still count.",
    "Give yourself permission to rest and recharge.",
  ],
};

/**
 * Pick a rotating message for the given phase based on the day of the year,
 * so the message feels fresh but doesn't change every popup open.
 * @param {string} phaseKey
 * @param {Date} [today]
 * @returns {string}
 */
export function getWellnessMessage(phaseKey, today = new Date()) {
  const messages = WELLNESS_MESSAGES[phaseKey] || WELLNESS_MESSAGES.follicular;
  const startOfYear = new Date(today.getFullYear(), 0, 0);
  const dayOfYear = daysBetween(startOfYear, today);
  const index = dayOfYear % messages.length;
  return messages[index];
}

/**
 * Format a Date as a friendly, readable string, e.g. "Monday, 6 July 2026".
 * @param {Date} date
 * @returns {string}
 */
export function formatFriendlyDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Format a Date as an ISO-like yyyy-mm-dd string suitable for <input type="date">.
 * @param {Date} date
 * @returns {string}
 */
export function formatInputDate(date) {
  const d = toMidnight(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
