/**
 * options.js
 * -----------------------------------------------------------------------
 * Logic for the Settings page: load existing cycle info into the form,
 * save changes back to chrome.storage.local, and offer a full data reset.
 * -----------------------------------------------------------------------
 */

const lastPeriodInput = document.getElementById("last-period-input");
const cycleLengthInput = document.getElementById("cycle-length-input");
const saveBtn = document.getElementById("save-btn");
const saveStatus = document.getElementById("save-status");
const resetBtn = document.getElementById("reset-btn");

init();

async function init() {
  const data = await chrome.storage.local.get(["lastPeriodDate", "cycleLength"]);

  lastPeriodInput.value = data.lastPeriodDate || formatInputDate(new Date());
  cycleLengthInput.value = data.cycleLength || 28;

  saveBtn.addEventListener("click", handleSave);
  resetBtn.addEventListener("click", handleReset);
}

async function handleSave() {
  const lastPeriodDate = lastPeriodInput.value;
  const cycleLength = parseInt(cycleLengthInput.value, 10) || 28;

  if (!lastPeriodDate) {
    showStatus("Please choose a valid date.", true);
    return;
  }

  await chrome.storage.local.set({ lastPeriodDate, cycleLength });

  // Tell the background service worker to reschedule notifications
  // now that the cycle data has changed.
  chrome.runtime.sendMessage({ type: "RESCHEDULE_ALARMS" });

  showStatus("Saved! Your dashboard will reflect these changes. ✅");
}

async function handleReset() {
  const confirmed = confirm(
    "This will erase all Meri Sakhi data on this device, including your cycle info and mood history. Continue?"
  );
  if (!confirmed) return;

  await chrome.storage.local.clear();
  showStatus("All data has been reset. You can set up Meri Sakhi again from the popup.");

  lastPeriodInput.value = formatInputDate(new Date());
  cycleLengthInput.value = 28;
}

function showStatus(text, isError = false) {
  saveStatus.textContent = text;
  saveStatus.style.color = isError ? "#e5537a" : "";
  setTimeout(() => {
    saveStatus.textContent = "";
  }, 4000);
}

/**
 * Format a Date as yyyy-mm-dd for <input type="date">.
 * Duplicated locally (rather than importing utils/cycle.js) because this
 * file is loaded as a classic script, not an ES module.
 * @param {Date} date
 * @returns {string}
 */
function formatInputDate(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
