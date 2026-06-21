(async () => {
  try {
    const { pendingLeonardoLogin } = await chrome.storage.local.get(["pendingLeonardoLogin"]);
    if (!pendingLeonardoLogin) return;

    const maxAgeMs = 5 * 60 * 1000;
    if (Date.now() - Number(pendingLeonardoLogin.createdAt || 0) > maxAgeMs) {
      await chrome.storage.local.remove(["pendingLeonardoLogin"]);
      return;
    }

    const localData = pendingLeonardoLogin.localStorage || {};
    const sessionData = pendingLeonardoLogin.sessionStorage || {};

    for (const [key, value] of Object.entries(localData)) {
      if (value != null) localStorage.setItem(key, String(value));
    }

    for (const [key, value] of Object.entries(sessionData)) {
      if (value != null) sessionStorage.setItem(key, String(value));
    }

    await chrome.storage.local.remove(["pendingLeonardoLogin"]);

    if (!sessionStorage.getItem("__leo_loader_reloaded")) {
      sessionStorage.setItem("__leo_loader_reloaded", "1");
      location.replace("https://app.leonardo.ai/");
    }
  } catch (error) {
    console.warn("Leonardo loader content error", error);
  }
})();
