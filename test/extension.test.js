const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

const TABS = [
  { id: 3, index: 2, highlighted: true, currentWindow: true, url: "https://c.example/" },
  { id: 1, index: 0, highlighted: true, currentWindow: true, url: "https://a.example/" },
  { id: 2, index: 1, highlighted: false, currentWindow: true, url: "https://b.example/" },
  { id: 4, index: 0, highlighted: true, currentWindow: false, url: "https://other-window.example/" }
];

async function openPage(file, chrome, beforeScripts = () => {}) {
  const { window } = await JSDOM.fromFile(path.join(root, file), {
    runScripts: "dangerously",
    resources: "usable",
    beforeParse(page) {
      page.chrome = chrome;
      beforeScripts(page.document);
    }
  });
  await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  return window.document;
}

function chromeEvent() {
  const listeners = [];
  return {
    addListener: (listener) => listeners.push(listener),
    fire: (...args) => Promise.allSettled(listeners.map(async (listener) => listener(...args)))
  };
}

// Chrome itself: the tab strip, the synced storage, the action menu and the clipboard. The service
// worker, the offscreen page and the options page in it are the extension's own files.
async function installExtension({ clipboardWorks = true, stored = {}, onCopy } = {}) {
  const tabs = TABS.map((tab) => ({ ...tab, windowId: tab.currentWindow ? 1 : 2 }));
  const browser = { clipboard: null, openTabs: tabs.map((tab) => tab.id), menu: [], tabs };
  const actionClicked = chromeEvent();
  const installed = chromeEvent();
  const menuClicked = chromeEvent();
  const offscreenListeners = [];
  const storage = {
    sync: {
      get: async (defaults) => ({ ...defaults, ...stored }),
      set: async (values) => void Object.assign(stored, values)
    }
  };

  function copySelection(document) {
    if (!clipboardWorks) return false;
    const field = document.querySelector("textarea");
    browser.clipboard = field.value.slice(field.selectionStart, field.selectionEnd);
    onCopy?.(tabs);
    return true;
  }

  const chrome = {
    storage,
    action: { onClicked: actionClicked },
    contextMenus: { create: (item) => browser.menu.push(item), onClicked: menuClicked },
    offscreen: {
      Reason: { CLIPBOARD: "CLIPBOARD" },
      hasDocument: async () => offscreenListeners.length > 0,
      createDocument: ({ url }) =>
        openPage(
          url,
          { runtime: { onMessage: { addListener: (it) => offscreenListeners.push(it) } } },
          (document) => {
            document.execCommand = () => copySelection(document);
          }
        )
    },
    runtime: {
      onInstalled: installed,
      sendMessage: (message) =>
        new Promise((resolve, reject) => {
          if (offscreenListeners.length === 0) reject(new Error("Receiving end does not exist."));
          for (const listener of offscreenListeners) listener(message, {}, resolve);
        })
    },
    tabs: {
      query: async (wanted) =>
        tabs
          .filter((tab) => Object.entries(wanted).every(([key, value]) => tab[key] === value))
          .map((tab) => ({ ...tab })),
      remove: async (ids) => {
        browser.openTabs = browser.openTabs.filter((id) => !ids.includes(id));
      }
    }
  };

  const worker = fs.readFileSync(path.join(root, manifest.background.service_worker), "utf8");
  vm.runInNewContext(worker, { chrome });
  await installed.fire();

  return {
    browser,
    clickToolbarButton: (tab) => actionClicked.fire(tab),
    clickMenuItem: (title, tab) =>
      menuClicked.fire({ menuItemId: browser.menu.find((item) => item.title === title).id }, tab),
    openOptions: () => openPage(manifest.options_page, { storage })
  };
}

async function saveOptions(extension, { separator, closeAfterCopy }) {
  const page = await extension.openOptions();
  page.getElementById("separator").value = separator;
  page.getElementById("closeAfterCopy").checked = closeAfterCopy;
  page.getElementById("save").click();
}

test("the toolbar button and the menu copy the selected tabs from left to right", async () => {
  for (const copy of ["clickToolbarButton", "clickMenuItem"]) {
    const extension = await installExtension();
    if (copy === "clickToolbarButton") await extension.clickToolbarButton();
    else await extension.clickMenuItem("Copy selected tabs' links");
    assert.equal(extension.browser.clipboard, "https://a.example/ https://c.example/", copy);
    assert.deepEqual(extension.browser.openTabs, [3, 1, 2, 4], copy);
  }
});

test("saved options apply to the next copy and are shown when the options open again", async () => {
  const extension = await installExtension();
  await saveOptions(extension, { separator: "\\n", closeAfterCopy: true });

  await extension.clickToolbarButton();
  assert.equal(extension.browser.clipboard, "https://a.example/\nhttps://c.example/");
  assert.deepEqual(extension.browser.openTabs, [2, 4]);

  const page = await extension.openOptions();
  assert.equal(page.getElementById("separator").value, "\\n");
  assert.equal(page.getElementById("closeAfterCopy").checked, true);
});

test("both commands target the invoking window even after focus changes", async () => {
  for (const command of ["toolbar", "menu"]) {
    const extension = await installExtension({ stored: { closeAfterCopy: true } });
    const tab = extension.browser.tabs[3];
    if (command === "toolbar") await extension.clickToolbarButton(tab);
    else await extension.clickMenuItem("Copy selected tabs' links", tab);
    assert.equal(extension.browser.clipboard, "https://other-window.example/");
    assert.deepEqual(extension.browser.openTabs, [3, 1, 2]);
  }
});

test("close-after-copy leaves URL-less tabs open", async () => {
  const extension = await installExtension({ stored: { closeAfterCopy: true } });
  extension.browser.tabs[0].url = "";
  await extension.clickToolbarButton();
  assert.equal(extension.browser.clipboard, "https://a.example/");
  assert.deepEqual(extension.browser.openTabs, [3, 2, 4]);
});

test("navigation or deselection during clipboard startup cancels closing that tab", async () => {
  for (const change of [
    { url: "https://new.example/" },
    { pendingUrl: "https://new.example/" },
    { highlighted: false }
  ]) {
    const extension = await installExtension({
      stored: { closeAfterCopy: true },
      onCopy: (tabs) => Object.assign(tabs[0], change)
    });
    await extension.clickToolbarButton();
    assert.equal(extension.browser.clipboard, "https://a.example/ https://c.example/");
    assert.deepEqual(extension.browser.openTabs, [3, 2, 4]);
  }
});

test("invalid synced preferences cannot enable closing or break the options page", async () => {
  const extension = await installExtension({ stored: { closeAfterCopy: "false", separator: 42 } });
  await extension.clickToolbarButton();
  assert.equal(extension.browser.clipboard, "https://a.example/ https://c.example/");
  assert.deepEqual(extension.browser.openTabs, [3, 1, 2, 4]);
  const page = await extension.openOptions();
  assert.equal(page.getElementById("closeAfterCopy").checked, false);
  assert.equal(page.getElementById("separator").value, " ");
});

test("tabs stay open when their links could not be copied", async () => {
  const extension = await installExtension({ clipboardWorks: false });
  await saveOptions(extension, { separator: " ", closeAfterCopy: true });
  await extension.clickToolbarButton();
  assert.deepEqual(extension.browser.openTabs, [3, 1, 2, 4]);
});
