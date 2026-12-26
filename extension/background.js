// CalmWeb AI - background service worker
// Keeps the ad-network blocking rules in sync with the user's settings
// and shows how many distractions were blocked on the current tab.

const DEFAULTS = {
  enabled: true,
  hideAds: true,
  blockPopups: true,
  protectLearning: true,
  font: "default",
  textScale: 100,
  lineHeight: 0,
  readingMask: false,
  palette: "none",
  simplifyOnSelect: true,
  summaryDetail: 1,
  pausedSites: []
};

async function syncAdRules() {
  const s = await chrome.storage.sync.get(DEFAULTS);
  const on = s.enabled && s.hideAds;
  try {
    await chrome.declarativeNetRequest.updateEnabledRulesets(
      on ? { enableRulesetIds: ["ad_blocking"] } : { disableRulesetIds: ["ad_blocking"] }
    );
  } catch (err) {
    console.warn("CalmWeb: could not update ad rules", err);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.sync.get(null);
  await chrome.storage.sync.set({ ...DEFAULTS, ...current });
  chrome.action.setBadgeBackgroundColor({ color: "#2e7d52" });
  syncAdRules();
});

chrome.runtime.onStartup.addListener(syncAdRules);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && (changes.enabled || changes.hideAds)) syncAdRules();
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.type === "calmweb:count" && sender.tab && sender.tab.id != null) {
    const total = msg.total || 0;
    chrome.action.setBadgeBackgroundColor({ color: "#2e7d52", tabId: sender.tab.id });
    chrome.action.setBadgeText({ text: total ? String(Math.min(total, 999)) : "", tabId: sender.tab.id });
  }
});

// ---------- Right-click menu, keyboard shortcuts and welcome page ----------
const sendToTab = (tabId, message) => {
  if (tabId == null) return;
  chrome.tabs.sendMessage(tabId, message).catch(() => {});
};

chrome.runtime.onInstalled.addListener((details) => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "cw-simplify", title: "Simplify with CalmWeb", contexts: ["selection"] });
    chrome.contextMenus.create({ id: "cw-read", title: "Read aloud with CalmWeb", contexts: ["selection"] });
  });
  if (details.reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("welcome/welcome.html") });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab) return;
  if (info.menuItemId === "cw-simplify") sendToTab(tab.id, { type: "calmweb:simplifySelection" });
  if (info.menuItemId === "cw-read") sendToTab(tab.id, { type: "calmweb:speak", text: info.selectionText || "" });
});

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  if (command === "toggle-calm") sendToTab(tab.id, { type: "calmweb:toggle" });
  if (command === "read-selection") sendToTab(tab.id, { type: "calmweb:speakSelection" });
});
