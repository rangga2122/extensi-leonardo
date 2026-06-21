const LEONARDO_HOME = "https://app.leonardo.ai/";

function storageGet(keys) {
  return chrome.storage.local.get(keys);
}

function storageSet(value) {
  return chrome.storage.local.set(value);
}

function accountKey(account) {
  return account.loaderId || account.id || account.email || account.auth_file || "";
}

function cookieUrl(cookie) {
  const domain = String(cookie.domain || "app.leonardo.ai").replace(/^\./, "");
  const scheme = cookie.secure === false ? "http" : "https";
  const path = cookie.path || "/";
  return `${scheme}://${domain}${path.startsWith("/") ? path : `/${path}`}`;
}

function sameSiteValue(value) {
  const text = String(value || "").toLowerCase();
  if (text === "strict") return "strict";
  if (text === "lax") return "lax";
  if (text === "none" || text === "no_restriction") return "no_restriction";
  return "unspecified";
}

async function clearLeonardoCookies() {
  const cookies = await chrome.cookies.getAll({});
  const targets = cookies.filter((cookie) => String(cookie.domain || "").toLowerCase().includes("leonardo.ai"));
  await Promise.all(targets.map((cookie) => {
    return chrome.cookies.remove({
      url: cookieUrl(cookie),
      name: cookie.name,
      storeId: cookie.storeId
    }).catch(() => null);
  }));
}

async function setLeonardoCookies(account) {
  const sourceCookies = account.all_cookies || account.leonardo_cookies || [];
  const cookies = sourceCookies.filter((cookie) => {
    return String(cookie.domain || "").toLowerCase().includes("leonardo.ai");
  });

  for (const cookie of cookies) {
    if (!cookie.name || cookie.value == null) continue;
    const details = {
      url: cookieUrl(cookie),
      name: cookie.name,
      value: String(cookie.value),
      path: cookie.path || "/",
      secure: cookie.secure !== false,
      httpOnly: Boolean(cookie.httpOnly),
      sameSite: sameSiteValue(cookie.sameSite)
    };

    if (cookie.domain) {
      details.domain = cookie.domain;
    }

    if (typeof cookie.expires === "number" && cookie.expires > 0) {
      details.expirationDate = cookie.expires;
    }

    try {
      await chrome.cookies.set(details);
    } catch (error) {
      console.warn("Cookie skipped", cookie.name, error);
    }
  }

  return cookies.length;
}

async function openAccount(accountId) {
  const { accounts = [] } = await storageGet(["accounts"]);
  const account = accounts.find((item) => accountKey(item) === accountId);
  if (!account) {
    throw new Error("Account not found");
  }

  await clearLeonardoCookies();
  const cookieCount = await setLeonardoCookies(account);

  await storageSet({
    activeAccountId: accountId,
    pendingLeonardoLogin: {
      accountId,
      localStorage: account.localStorage || {},
      sessionStorage: account.sessionStorage || {},
      createdAt: Date.now()
    }
  });

  const tab = await chrome.tabs.create({ url: LEONARDO_HOME, active: true });
  return {
    ok: true,
    tabId: tab.id,
    cookies: cookieCount
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "OPEN_ACCOUNT") {
    return false;
  }

  openAccount(message.accountId)
    .then((result) => sendResponse(result))
    .catch((error) => sendResponse({ ok: false, error: String(error.message || error) }));

  return true;
});
