// Global Layout, Navigation & RBAC Guard
import { initAuth, signIn, signOut } from "./auth.js";

// Global loading element control
export function showLoader() {
  const loader = document.getElementById("global-loader");
  if (loader) loader.classList.remove("hidden");
}

export function hideLoader() {
  const loader = document.getElementById("global-loader");
  if (loader) loader.classList.add("hidden");
}

// Icons (Chibi style SVGs)
const ICONS = {
  home: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>`,
  create: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>`,
  sword: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`,
  // Admin Sword icon: let's draw an actual sword!
  adminSword: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 4.5l-15 15M17.25 3.75l3 3m-3-3l-3.5 3.5m6.5-.5l-3.5 3.5m-5.5 3.5l-4 4m6 0l-2 2" /></svg>`,
  profile: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>`
};

// Main Navbar render function
function renderNavbars(clerkUser, backendUser) {
  const container = document.getElementById("navbar-container");
  if (!container) return;

  const currentPath = window.location.pathname;
  const isPageActive = (filename) => currentPath.endsWith(filename) || (filename === "index.html" && (currentPath === "/" || currentPath.endsWith("index.html")));

  const role = backendUser ? backendUser.role : null;
  const isSignedIn = Boolean(clerkUser);
  const isCreator = role === "Content Creator" || role === "Security" || role === "Admin";
  const isSecurity = role === "Security";
  const isAdmin = role === "Admin";
  const profileName = backendUser?.displayName || clerkUser?.fullName || clerkUser?.username || "Guest";
  const profileAvatar = backendUser?.avatar || clerkUser?.imageUrl || "https://api.dicebear.com/7.x/bottts/svg?seed=profile";

  const roleBadge = role
    ? `<span class="ml-2 inline-flex items-center rounded-full border border-purple-300 bg-purple-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-purple-700">${role}</span>`
    : "";

  // 1. Desktop Navbar (Hidden on mobile)
  let desktopNavHtml = `
    <header class="hidden md:block sticky top-0 z-50 glass-panel border-b border-pink-200/50 px-6 py-4 mb-6 transition-all duration-300">
      <div class="max-w-6xl mx-auto flex items-center justify-between gap-4">
        <a href="index.html" class="flex items-center space-x-2 animate-chibi-float">
          <span class="text-3xl">✨</span>
          <span class="text-2xl font-extrabold tracking-tight text-purple-700 font-chibi">Anov-BL</span>
          ${roleBadge}
        </a>

        <nav class="flex items-center flex-wrap gap-2">
          <a href="index.html" class="px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all ${isPageActive("index.html") ? "bg-pink-100 text-pink-600 border border-pink-200" : "hover:bg-purple-50 text-purple-700"}">
            ${ICONS.home} <span>Home</span>
          </a>
  `;

  if (isCreator) {
    desktopNavHtml += `
          <a href="create.html" class="px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all ${isPageActive("create.html") ? "bg-pink-100 text-pink-600 border border-pink-200" : "hover:bg-purple-50 text-purple-700"}">
            ${ICONS.create} <span>Create</span>
          </a>
    `;
  }

  if (isSignedIn) {
    desktopNavHtml += `
          <a href="profile.html" class="px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all ${isPageActive("profile.html") ? "bg-purple-100 text-purple-700 border border-purple-200" : "hover:bg-purple-50 text-purple-700"}">
            ${ICONS.profile} <span>Profile</span>
          </a>
    `;
  }

  if (isAdmin) {
    desktopNavHtml += `
          <a href="admin.html" class="px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all ${isPageActive("admin.html") ? "bg-purple-100 text-purple-700 border border-purple-200 animate-pulse" : "hover:bg-purple-50 text-purple-700"}">
            ${ICONS.adminSword} <span>Admin</span>
          </a>
    `;
  }

  desktopNavHtml += `
        </nav>

        <div class="flex items-center space-x-4">
  `;

  if (isSignedIn) {
    desktopNavHtml += `
          <a href="profile.html" class="flex items-center space-x-3 bg-purple-50 hover:bg-purple-100 border border-purple-200/50 pl-3 pr-4 py-1.5 rounded-2xl transition-all">
            <img class="w-8 h-8 rounded-full border-2 border-purple-400 object-cover" src="${profileAvatar}" alt="avatar" />
            <div class="text-left">
              <p class="text-xs font-bold text-purple-900 leading-tight">${profileName}</p>
              <p class="text-[10px] text-purple-500 font-bold leading-none">${role || "Guest"}</p>
            </div>
          </a>
          <button id="logout-btn-desktop" class="chibi-btn px-4 py-2 text-xs text-white bg-slate-700 hover:bg-slate-800 rounded-xl">
            Log Out
          </button>
    `;
  } else {
    desktopNavHtml += `
          <button id="login-btn-desktop" class="chibi-btn chibi-btn-pink px-5 py-2.5 text-sm">
            Sign In / Sign Up ✨
          </button>
    `;
  }

  desktopNavHtml += `
        </div>
      </div>
    </header>
  `;

  // 2. Mobile Bottom Navbar (Floating pill, hidden on desktop)
  let mobileNavHtml = "";
  if (isSignedIn) {
    mobileNavHtml = `
      <div class="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-[440px]">
        <div class="glass-panel border border-pink-200/70 py-3 px-4 rounded-full flex items-center justify-around shadow-2xl gap-1">
          <a href="index.html" class="flex flex-col items-center justify-center p-2 rounded-2xl transition-all ${isPageActive("index.html") ? "text-pink-500 bg-pink-100/50 scale-110" : "text-purple-600"}">
            ${ICONS.home}
          </a>
          ${isCreator ? `<a href="create.html" class="flex flex-col items-center justify-center p-2 rounded-2xl transition-all ${isPageActive("create.html") ? "text-pink-500 bg-pink-100/50 scale-110" : "text-purple-600"}">${ICONS.create}</a>` : ""}
          <a href="profile.html" class="flex flex-col items-center justify-center p-2 rounded-2xl transition-all ${isPageActive("profile.html") ? "text-pink-500 bg-pink-100/50 scale-110" : "text-purple-600"}">
            ${ICONS.profile}
          </a>
          ${isAdmin ? `<a href="admin.html" class="flex flex-col items-center justify-center p-2 rounded-2xl transition-all ${isPageActive("admin.html") ? "text-purple-600 bg-purple-100/50 scale-110 animate-chibi-float" : "text-purple-600"}">${ICONS.adminSword}</a>` : ""}
          <button id="logout-btn-mobile" class="px-3 py-2 rounded-full bg-slate-800 text-[11px] font-black text-white">Logout</button>
        </div>
      </div>
    `;
  } else {
    mobileNavHtml = `
      <div class="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-[400px]">
        <div class="glass-panel border border-pink-200/70 p-3 rounded-3xl flex items-center justify-between shadow-2xl">
          <a href="index.html" class="text-xl font-extrabold text-purple-700 font-chibi flex items-center space-x-1">
            <span>✨</span> <span class="text-base">Anov-BL</span>
          </a>
          <button id="login-btn-mobile" class="chibi-btn chibi-btn-pink px-4 py-2 text-xs">
            Sign In / Up ✨
          </button>
        </div>
      </div>
    `;
  }

  container.innerHTML = desktopNavHtml + mobileNavHtml;

  // Attach Event Listeners
  const logDesktop = document.getElementById("logout-btn-desktop");
  if (logDesktop) logDesktop.onclick = signOut;

  const logMobile = document.getElementById("logout-btn-mobile");
  if (logMobile) logMobile.onclick = signOut;

  const linDesktop = document.getElementById("login-btn-desktop");
  if (linDesktop) {
    linDesktop.onclick = (event) => {
      event.preventDefault();
      signIn();
    };
  }

  const linMobile = document.getElementById("login-btn-mobile");
  if (linMobile) {
    linMobile.onclick = (event) => {
      event.preventDefault();
      signIn();
    };
  }
}

// Global Page Authorization Guards
function checkPagePermissions(backendUser) {
  const currentPath = window.location.pathname;
  const role = backendUser ? backendUser.role : null;
  
  // Admin page guard
  if (currentPath.endsWith("admin.html")) {
    if (!backendUser || role !== "Admin") {
      alert("Access Denied! Admins only.");
      window.location.href = "index.html";
    }
  }
  
  // Create page guard
  if (currentPath.endsWith("create.html")) {
    if (!backendUser || (role !== "Admin" && role !== "Security" && role !== "Content Creator")) {
      alert("Access Denied! Creators only.");
      window.location.href = "index.html";
    }
  }
  
  // Profile page guard
  if (currentPath.endsWith("profile.html")) {
    if (!backendUser) {
      alert("Access Denied! Please sign in first.");
      window.location.href = "index.html";
    }
  }
}

// Kickoff Authentication on document load
document.addEventListener("DOMContentLoaded", async () => {
  // 1. Create the loader element FIRST (before trying to show it)
  if (!document.getElementById("global-loader")) {
    const loaderDiv = document.createElement("div");
    loaderDiv.id = "global-loader";
    loaderDiv.className = "fixed inset-0 z-[9999] flex items-center justify-center transition-all duration-300";
    loaderDiv.style.background = "rgba(255, 250, 240, 0.95)";
    loaderDiv.style.backdropFilter = "blur(10px)";
    loaderDiv.innerHTML = `
      <div class="text-center">
        <div class="w-16 h-16 border-t-4 border-b-4 border-purple-500 rounded-full animate-spin-reverse mb-4"></div>
        <p class="font-chibi font-bold text-lg text-purple-700 animate-pulse">Đang tải...</p>
      </div>
    `;
    document.body.appendChild(loaderDiv);
  }

  showLoader();

  // 2. Safety timeout – GUARANTEE the loader disappears after 8 seconds
  //    even if Clerk CDN is down, network is slow, or any async call hangs.
  let loaderDismissed = false;
  const safetyTimer = setTimeout(() => {
    if (!loaderDismissed) {
      console.warn("[ChibiApp] Safety timeout reached – forcing loader hide.");
      loaderDismissed = true;
      hideLoader();
      document.dispatchEvent(new CustomEvent("authLoaded", { detail: { clerkUser: null, backendUser: null } }));
    }
  }, 8000);

  // 3. Normal auth flow
  try {
    await initAuth(async (clerkUser, backendUser) => {
      if (loaderDismissed) return;
      try {
        loaderDismissed = true;
        clearTimeout(safetyTimer);

        renderNavbars(clerkUser, backendUser);
        checkPagePermissions(backendUser);

        const event = new CustomEvent("authLoaded", { detail: { clerkUser, backendUser } });
        document.dispatchEvent(event);

        hideLoader();
      } catch (err) {
        console.error("Auth loaded callback error:", err);
        hideLoader();
      }
    });
  } catch (err) {
    console.error("Auth initialization failed:", err);
    if (!loaderDismissed) {
      loaderDismissed = true;
      clearTimeout(safetyTimer);
      hideLoader();
      document.dispatchEvent(new CustomEvent("authLoaded", { detail: { clerkUser: null, backendUser: null } }));
    }
  }
});
