const fileInput = document.getElementById("fileInput");
const clearButton = document.getElementById("clearButton");
const accountList = document.getElementById("accountList");
const countText = document.getElementById("countText");
const statusText = document.getElementById("statusText");

let accounts = [];
let activeAccountId = "";

function setStatus(text, type = "") {
  statusText.textContent = text;
  statusText.className = type;
}

function accountKey(account) {
  return account.loaderId || account.id || account.email || account.auth_file || "";
}

function normalizeAccount(raw, filename, index) {
  const account = { ...raw };
  const email = account.email || account.auth0Email || filename.replace(/\.json$/i, "");
  account.email = email;
  account.loaderId = account.id || email || `${filename}:${index}`;
  account.all_cookies = Array.isArray(account.all_cookies) ? account.all_cookies : [];
  account.leonardo_cookies = Array.isArray(account.leonardo_cookies) ? account.leonardo_cookies : [];
  account.localStorage = account.localStorage && typeof account.localStorage === "object" ? account.localStorage : {};
  account.sessionStorage = account.sessionStorage && typeof account.sessionStorage === "object" ? account.sessionStorage : {};
  return account;
}

function accountDisplayName(index) {
  return `Akun ${index + 1}`;
}

function extractAccounts(json, filename) {
  const rawList = Array.isArray(json)
    ? json
    : Array.isArray(json.accounts)
      ? json.accounts
      : [json];

  return rawList
    .filter((item) => item && typeof item === "object")
    .map((item, index) => normalizeAccount(item, filename, index));
}

async function saveAccounts(nextAccounts) {
  accounts = nextAccounts;
  await chrome.storage.local.set({ accounts });
  render();
}

async function loadAccounts() {
  const data = await chrome.storage.local.get(["accounts", "activeAccountId"]);
  accounts = Array.isArray(data.accounts) ? data.accounts : [];
  activeAccountId = data.activeAccountId || "";
  render();
}

function render() {
  countText.textContent = `${accounts.length} akun`;
  accountList.textContent = "";

  if (!accounts.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Belum ada akun. Import file JSON dari folder auth_accounts.";
    accountList.appendChild(empty);
    return;
  }

  for (const [index, account] of accounts.entries()) {
    const displayName = accountDisplayName(index);
    const key = accountKey(account);
    const isActive = key && key === activeAccountId;
    const row = document.createElement("div");
    row.className = isActive ? "account active" : "account";

    const info = document.createElement("div");
    const title = document.createElement("div");
    title.className = "email";
    title.textContent = displayName;

    if (isActive) {
      const badge = document.createElement("span");
      badge.className = "active-badge";
      badge.textContent = "SEDANG TERBUKA";
      title.appendChild(badge);
    }

    const meta = document.createElement("div");
    meta.className = "meta";
    const cookies = (account.all_cookies || account.leonardo_cookies || []).filter((cookie) => {
      return String(cookie.domain || "").toLowerCase().includes("leonardo.ai");
    }).length;
    const credits = account.credit_balance ?? "-";
    meta.textContent = `Credits: ${credits} | Leonardo cookies: ${cookies}`;

    info.append(title, meta);

    const openButton = document.createElement("button");
    openButton.className = isActive ? "open active-button" : "open";
    openButton.type = "button";
    openButton.textContent = isActive ? "Aktif" : "Buka";
    openButton.addEventListener("click", async () => {
      openButton.disabled = true;
      activeAccountId = key;
      await chrome.storage.local.set({ activeAccountId });
      render();
      setStatus(`Membuka ${displayName}...`, "warn");
      const response = await chrome.runtime.sendMessage({
        type: "OPEN_ACCOUNT",
        accountId: key
      });
      if (response && response.ok) {
        setStatus(`Terbuka: ${displayName}`, "ok");
      } else {
        const data = await chrome.storage.local.get(["activeAccountId"]);
        activeAccountId = data.activeAccountId || "";
        if (activeAccountId === key) {
          activeAccountId = "";
          await chrome.storage.local.remove(["activeAccountId"]);
        }
        setStatus(response?.error || "Gagal buka akun", "error");
        render();
      }
    });

    row.append(info, openButton);
    accountList.appendChild(row);
  }
}

fileInput.addEventListener("change", async () => {
  const files = Array.from(fileInput.files || []);
  if (!files.length) return;

  const imported = [];
  for (const file of files) {
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      imported.push(...extractAccounts(json, file.name));
    } catch (error) {
      setStatus(`Gagal import ${file.name}`, "error");
    }
  }

  const byKey = new Map(accounts.map((account) => [accountKey(account), account]));
  for (const account of imported) {
    byKey.set(accountKey(account), account);
  }

  await saveAccounts(Array.from(byKey.values()));
  setStatus(`Import ${imported.length} akun`, "ok");
  fileInput.value = "";
});

clearButton.addEventListener("click", async () => {
  await saveAccounts([]);
  activeAccountId = "";
  await chrome.storage.local.remove(["pendingLeonardoLogin", "activeAccountId"]);
  setStatus("List dikosongkan", "warn");
});

loadAccounts();
