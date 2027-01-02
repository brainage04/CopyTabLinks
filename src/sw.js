const MENU_COPY = "copy-selected-tab-links";
const MENU_OPTIONS = "open-options";
const OFFSCREEN_URL = "src/offscreen.html";

const DEFAULTS = {
  closeAfterCopy: false,
  separator: " "
};

async function getSettings() {
  const settings = await chrome.storage.sync.get(DEFAULTS);
  return {
    closeAfterCopy: settings.closeAfterCopy === true,
    separator: typeof settings.separator === "string" ? settings.separator : DEFAULTS.separator
  };
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_COPY,
    title: "Copy selected tabs' links",
    contexts: ["action"]
  });

  chrome.contextMenus.create({
    id: MENU_OPTIONS,
    title: "Options…",
    contexts: ["action"]
  });
});

let creatingOffscreen = null;

async function ensureOffscreenDocument() {
  if (creatingOffscreen) return creatingOffscreen;
  if (await chrome.offscreen.hasDocument()) return creatingOffscreen;

  creatingOffscreen ??= chrome.offscreen
    .createDocument({
      url: OFFSCREEN_URL,
      reasons: [chrome.offscreen.Reason.CLIPBOARD],
      justification: "Write the selected tabs' URLs to the clipboard."
    })
    .finally(() => {
      creatingOffscreen = null;
    });
  await creatingOffscreen;
}

// Copying from the extension's own offscreen document avoids the page's clipboard
// permission prompt, which Chrome shows when the active tab has no user activation.
async function writeClipboard(text) {
  await ensureOffscreenDocument();
  const response = await chrome.runtime.sendMessage({ target: "offscreen", type: "copy", text });
  if (!response?.ok) {
    throw new Error("Copying to the clipboard failed.");
  }
}

async function copySelectedTabUrls(tab) {
  const selection = {
    highlighted: true,
    ...(tab ? { windowId: tab.windowId } : { currentWindow: true })
  };
  const [tabs, { separator, closeAfterCopy }] = await Promise.all([
    chrome.tabs.query(selection),
    getSettings()
  ]);
  const copied = tabs.filter((t) => typeof t.url === "string" && t.url.length > 0);
  if (!copied.length) return;

  copied.sort((a, b) => a.index - b.index);
  await writeClipboard(copied.map((t) => t.url).join(separator));

  if (!closeAfterCopy) return;

  // The offscreen document can take time to load. Never close a different
  // page, a deselected tab or a tab that didn't contribute a URL.
  const urls = new Map(copied.map((t) => [t.id, t.url]));
  const tabIds = (await chrome.tabs.query(selection))
    .filter((t) => urls.has(t.id) && urls.get(t.id) === t.url && !t.pendingUrl)
    .map((t) => t.id)
    .filter((id) => Number.isInteger(id) && id >= 0);
  if (tabIds.length > 0) {
    await chrome.tabs.remove(tabIds);
  }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === MENU_COPY) {
    await copySelectedTabUrls(tab);
    return;
  }

  if (info.menuItemId === MENU_OPTIONS) {
    await chrome.runtime.openOptionsPage();
  }
});

chrome.action.onClicked.addListener(copySelectedTabUrls);
