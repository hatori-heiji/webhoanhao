// Clerk Authentication Integration

let clerkInstance = null;
let backendUser = null;

// Decode the Clerk Frontend API hostname from a publishable key
function decodeFrontendApi(publishableKey) {
  try {
    if (!publishableKey || typeof publishableKey !== "string") return null;

    let encoded = "";
    if (publishableKey.startsWith("pk_test_")) {
      encoded = publishableKey.substring(8);
    } else if (publishableKey.startsWith("pk_live_")) {
      encoded = publishableKey.substring(8);
    } else {
      return null;
    }

    const padding = encoded.length % 4;
    if (padding) encoded += "=".repeat(4 - padding);
    const decoded = atob(encoded);
    return decoded.endsWith("$") ? decoded.slice(0, -1) : decoded;
  } catch (e) {
    console.error("Failed to decode Clerk publishable key:", e);
    return null;
  }
}

// Load a <script> from a URL with a timeout guarantee
function loadScript(src, timeoutMs = 15000, publishableKey = null) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.crossOrigin = "anonymous";
    if (publishableKey) {
      script.setAttribute("data-clerk-publishable-key", publishableKey);
    }

    const timer = setTimeout(() => {
      reject(new Error("Script load timed out: " + src));
    }, timeoutMs);

    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = () => { clearTimeout(timer); reject(new Error("Script load failed: " + src)); };

    document.head.appendChild(script);
  });
}

// Fetches the config and dynamically loads Clerk JS SDK
async function loadClerkSDK() {
  try {
    const res = await fetch("/api/auth/config");
    if (!res.ok) throw new Error("Failed to fetch auth configuration (HTTP " + res.status + ")");
    const config = await res.json();

    if (!config.publishableKey || typeof config.publishableKey !== "string") {
      console.warn("Clerk Publishable Key is missing in backend config!");
      return null;
    }

    const publishableKey = config.publishableKey.trim();
    if (!publishableKey.startsWith("pk_test_") && !publishableKey.startsWith("pk_live_")) {
      console.warn("Clerk Publishable Key format looks invalid:", publishableKey);
      return null;
    }

    const frontendApi = decodeFrontendApi(publishableKey);
    const scriptUrl = frontendApi
      ? `https://${frontendApi}/npm/@clerk/clerk-js@latest/dist/clerk.browser.js`
      : `https://cdn.jsdelivr.net/npm/@clerk/clerk-js@latest/dist/clerk.browser.js`;

    console.log("[ChibiAuth] Loading Clerk JS from:", scriptUrl);

    await loadScript(scriptUrl, 15000, publishableKey);

    const ClerkFactory = window.Clerk;
    if (!ClerkFactory) {
      throw new Error("window.Clerk is not defined after script load");
    }

    let clerk;
    if (typeof ClerkFactory === "function") {
      clerk = new ClerkFactory(publishableKey);
      await clerk.load();
    } else if (ClerkFactory && typeof ClerkFactory.load === "function") {
      await ClerkFactory.load({ publishableKey });
      clerk = ClerkFactory;
    } else if (ClerkFactory && typeof ClerkFactory.__unstable__ === "object") {
      const unstable = ClerkFactory.__unstable__;
      if (typeof unstable?.load === "function") {
        await unstable.load({ publishableKey });
        clerk = unstable;
      } else {
        throw new Error("Unexpected Clerk global type: " + typeof ClerkFactory);
      }
    } else {
      throw new Error("Unexpected Clerk global type: " + typeof ClerkFactory);
    }

    clerkInstance = clerk;
    console.log("[ChibiAuth] Clerk loaded successfully. User:", clerk.user ? clerk.user.id : "(none)");
    return clerk;
  } catch (err) {
    console.error("[ChibiAuth] Clerk SDK loading failed:", err);
    return null;
  }
}

// Synchronizes Clerk session with Sanity backend
async function syncUserWithBackend() {
  if (!clerkInstance || !clerkInstance.user) {
    backendUser = null;
    return null;
  }

  try {
    const token = await clerkInstance.session.getToken();
    const clerkUser = clerkInstance.user;

    // Extract name and avatar
    const username = clerkUser.username || clerkUser.primaryEmailAddress?.emailAddress?.split("@")[0] || clerkUser.id;
    const displayName = clerkUser.fullName || clerkUser.firstName || username;
    const avatar = clerkUser.imageUrl;

    const response = await fetch("/api/auth/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ username, displayName, avatar })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      console.error("Sync error response:", errData);

      if (response.status === 403) {
        alert("Your account has been banned: " + (errData.error || "Banned"));
        await clerkInstance.signOut();
        window.location.reload();
        return null;
      }
      throw new Error(errData.error || "Failed to sync user with backend");
    }

    backendUser = await response.json();
    return backendUser;
  } catch (err) {
    console.error("Error syncing user with backend:", err);
    return null;
  }
}

// Initializes authentication
export async function initAuth(onAuthChange) {
  try {
    const clerk = await loadClerkSDK();
    if (!clerk) {
      console.warn("[ChibiAuth] Clerk unavailable – continuing as guest.");
      if (onAuthChange) onAuthChange(null, null);
      return null;
    }

    // Sync initially
    if (clerk.user) {
      try {
        await syncUserWithBackend();
      } catch (syncErr) {
        console.error("Initial user sync failed:", syncErr);
      }
    }

    // Setup listener for auth state changes
    if (typeof clerk.addListener === "function") {
      clerk.addListener(async (resources) => {
        const user = resources?.user ?? null;
        if (user) {
          try { await syncUserWithBackend(); } catch (e) { console.error("Sync on change failed:", e); }
        } else {
          backendUser = null;
        }
        if (onAuthChange) onAuthChange(clerk.user, backendUser);
      });
    }

    if (onAuthChange) onAuthChange(clerk.user, backendUser);

    return { clerk, backendUser };
  } catch (e) {
    console.error("Error in initAuth:", e);
    if (onAuthChange) onAuthChange(null, null);
    return null;
  }
}

export function getClerk() {
  return clerkInstance;
}

export function getBackendUser() {
  return backendUser;
}

export async function getAuthToken() {
  if (clerkInstance && clerkInstance.session) {
    return await clerkInstance.session.getToken();
  }
  return null;
}

export function signIn() {
  try {
    const candidateInstances = [];
    if (clerkInstance) candidateInstances.push(clerkInstance);
    if (window.Clerk) candidateInstances.push(window.Clerk);

    const unstable = window.Clerk && window.Clerk.__unstable__ ? window.Clerk.__unstable__ : null;
    if (unstable) candidateInstances.push(unstable);

    for (const candidate of candidateInstances) {
      if (!candidate) continue;
      const methods = [
        candidate.openSignIn,
        candidate.openSignUp,
        candidate.openSignUp?.bind?.(candidate),
        candidate.openSignIn?.bind?.(candidate)
      ];
      for (const method of methods) {
        if (typeof method === "function") {
          try {
            method();
            return;
          } catch (err) {
            console.warn("[ChibiAuth] sign-in method failed", err);
          }
        }
      }
    }

    const fallback = unstable || window.Clerk;
    if (fallback && typeof fallback.mountOpenSignIn === "function") {
      try {
        fallback.mountOpenSignIn();
        return;
      } catch (err) {
        console.warn("[ChibiAuth] mountOpenSignIn failed", err);
      }
    }
  } catch (err) {
    console.warn("[ChibiAuth] sign-in handler error", err);
  }

  console.warn("[ChibiAuth] Auth is not ready yet; sign-in will remain unavailable until Clerk initializes.");
}

export function signOut() {
  if (clerkInstance && typeof clerkInstance.signOut === "function") {
    clerkInstance.signOut().then(() => {
      window.location.href = "/";
    });
  } else {
    window.location.href = "/";
  }
}
