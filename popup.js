/**
 * popup.js
 * -----------------------------------------------------------------------
 * Drives the Meri Sakhi popup: first-time setup, dashboard rendering,
 * phase info, wellness message, and the mood tracker.
 * -----------------------------------------------------------------------
 */

import {
  getCurrentCycleDay,
  getDaysUntilNextPeriod,
  getPhase,
  PHASE_INFO,
  getWellnessMessage,
  formatFriendlyDate,
  formatInputDate,
  toMidnight,
} from "./utils/cycle.js";

// Circle circumference for the SVG progress ring (r = 52)
const RING_CIRCUMFERENCE = 2 * Math.PI * 52;

// ------------------------------- DOM refs -------------------------------
const setupView = document.getElementById("setup-view");
const dashboardView = document.getElementById("dashboard-view");
const setupForm = document.getElementById("setup-form");
const setupLastPeriodInput = document.getElementById("setup-last-period");
const setupCycleLengthInput = document.getElementById("setup-cycle-length");

const greetingText = document.getElementById("greeting-text");
const todayDateEl = document.getElementById("today-date");
const cycleDayNumberEl = document.getElementById("cycle-day-number");
const ringProgressEl = document.getElementById("ring-progress");
const phaseNameEl = document.getElementById("phase-name");
const phaseEmojiEl = document.getElementById("phase-emoji");
const daysLeftEl = document.getElementById("days-left");

const phaseInfoTitle = document.getElementById("phase-info-title");
const phaseDescriptionEl = document.getElementById("phase-description");
const phaseExperienceList = document.getElementById("phase-experience-list");
const phaseSelfcareList = document.getElementById("phase-selfcare-list");

const wellnessMessageEl = document.getElementById("wellness-message");

const moodGrid = document.getElementById("mood-grid");
const moodTodayLabel = document.getElementById("mood-today-label");

const openOptionsBtn = document.getElementById("open-options-btn");

// ------------------------------- Init -------------------------------
init();

async function init() {
  // Default the setup form's date input to today, so the date picker
  // opens somewhere sensible.
  setupLastPeriodInput.value = formatInputDate(new Date());

  const data = await chrome.storage.local.get(["lastPeriodDate", "cycleLength"]);

  if (!data.lastPeriodDate || !data.cycleLength) {
    showSetupView();
  } else {
    showDashboardView(data.lastPeriodDate, data.cycleLength);
  }

  setupForm.addEventListener("submit", handleSetupSubmit);
  openOptionsBtn.addEventListener("click", () => chrome.runtime.openOptionsPage());
  moodGrid.addEventListener("click", handleMoodClick);
}

// ------------------------------- View switching -------------------------------
function showSetupView() {
  setupView.classList.remove("hidden");
  dashboardView.classList.add("hidden");
}

function showDashboardView(lastPeriodDate, cycleLength) {
  setupView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  renderDashboard(lastPeriodDate, cycleLength);
}

// ------------------------------- Setup form -------------------------------
async function handleSetupSubmit(event) {
  event.preventDefault();

  const lastPeriodDate = setupLastPeriodInput.value;
  const cycleLength = parseInt(setupCycleLengthInput.value, 10) || 28;

  if (!lastPeriodDate) {
    return;
  }

  await chrome.storage.local.set({ lastPeriodDate, cycleLength });

  // Ask the background service worker to (re)schedule notifications
  // now that we have real cycle data.
  chrome.runtime.sendMessage({ type: "RESCHEDULE_ALARMS" });

  showDashboardView(lastPeriodDate, cycleLength);
}

// ------------------------------- Dashboard rendering -------------------------------
function renderDashboard(lastPeriodDate, cycleLength) {
  const today = new Date();

  // Greeting based on time of day
  greetingText.textContent = `${getTimeBasedGreeting()} 👋`;
  todayDateEl.textContent = formatFriendlyDate(today);

  // Cycle day + phase
  const { cycleDay } = getCurrentCycleDay(lastPeriodDate, cycleLength, today);
  const daysUntilNext = getDaysUntilNextPeriod(lastPeriodDate, cycleLength, today);
  const phase = getPhase(cycleDay, cycleLength);
  const info = PHASE_INFO[phase.key];

  cycleDayNumberEl.textContent = cycleDay;
  phaseNameEl.textContent = info.name;
  phaseEmojiEl.textContent = info.emoji;

  if (daysUntilNext === 0) {
    daysLeftEl.textContent = "Your period may start today";
  } else if (daysUntilNext === 1) {
    daysLeftEl.textContent = "1 day until your next period";
  } else {
    daysLeftEl.textContent = `${daysUntilNext} days until your next period`;
  }

  // Progress ring: fraction of the cycle completed so far
  const progressFraction = Math.min(1, Math.max(0, cycleDay / cycleLength));
  const offset = RING_CIRCUMFERENCE * (1 - progressFraction);
  ringProgressEl.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
  ringProgressEl.style.strokeDashoffset = `${offset}`;

  // Phase info card
  phaseInfoTitle.textContent = info.name;
  phaseDescriptionEl.textContent = info.description;
  renderList(phaseExperienceList, info.mayExperience);
  renderList(phaseSelfcareList, info.selfCare);

  // Wellness message
  wellnessMessageEl.textContent = getWellnessMessage(phase.key, today);

  // Mood tracker: load today's saved mood, if any
  loadTodayMood(today, cycleDay);
}

function renderList(ulElement, items) {
  ulElement.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    ulElement.appendChild(li);
  });
}

function getTimeBasedGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

// ------------------------------- Mood tracker -------------------------------
function todayKey(date) {
  return `mood_${formatInputDate(date)}`;
}

async function loadTodayMood(today, cycleDay) {
  const key = todayKey(today);
  const result = await chrome.storage.local.get([key]);
  const entry = result[key];

  clearMoodSelection();

  if (entry) {
    const btn = moodGrid.querySelector(`[data-mood="${entry.mood}"]`);
    if (btn) btn.classList.add("selected");
    moodTodayLabel.textContent = `Today's mood: ${entry.emoji} (saved)`;
  } else {
    moodTodayLabel.textContent = "Tap an emoji to log today's mood";
  }
}

function clearMoodSelection() {
  moodGrid.querySelectorAll(".mood-btn").forEach((btn) => btn.classList.remove("selected"));
}

async function handleMoodClick(event) {
  const button = event.target.closest(".mood-btn");
  if (!button) return;

  const mood = button.dataset.mood;
  const emoji = button.dataset.emoji;
  const today = new Date();

  const data = await chrome.storage.local.get(["lastPeriodDate", "cycleLength"]);
  const { cycleDay } = data.lastPeriodDate
    ? getCurrentCycleDay(data.lastPeriodDate, data.cycleLength || 28, today)
    : { cycleDay: null };

  const entry = {
    date: formatInputDate(today),
    mood,
    emoji,
    cycleDay,
  };

  const key = todayKey(today);
  await chrome.storage.local.set({ [key]: entry });

  clearMoodSelection();
  button.classList.add("selected");
  moodTodayLabel.textContent = `Today's mood: ${emoji} (saved)`;
}
