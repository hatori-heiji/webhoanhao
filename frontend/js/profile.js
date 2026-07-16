// Profile Page Logic
import { api } from "./api.js";
import { showLoader, hideLoader } from "./app.js";

let selectedAvatarFile = null;
let currentUser = null;

function populateProfile(user) {
  currentUser = user;
  const avatarImg = document.getElementById("profile-avatar");
  const roleBadge = document.getElementById("profile-role");
  const displayNameHeader = document.getElementById("profile-display-name");
  const usernameHeader = document.getElementById("profile-username");

  const displayNameInput = document.getElementById("display-name-input");
  const usernameInput = document.getElementById("username-input-disabled");

  if (avatarImg) avatarImg.src = user.avatar || "https://api.dicebear.com/7.x/bottts/svg";
  if (roleBadge) {
    roleBadge.textContent = user.role;
    if (user.role === "Admin") {
      roleBadge.className = "bg-purple-100 text-purple-700 text-xs font-black px-4 py-1.5 rounded-full border-2 border-purple-200 inline-block uppercase tracking-wider font-chibi animate-bounce";
    } else if (user.role === "Security") {
      roleBadge.className = "bg-indigo-100 text-indigo-700 text-xs font-black px-4 py-1.5 rounded-full border-2 border-indigo-200 inline-block uppercase tracking-wider font-chibi";
    } else {
      roleBadge.className = "bg-pink-100 text-pink-700 text-xs font-black px-4 py-1.5 rounded-full border-2 border-pink-200 inline-block uppercase tracking-wider font-chibi";
    }
  }

  if (displayNameHeader) displayNameHeader.textContent = user.displayName;
  if (usernameHeader) usernameHeader.textContent = user.username;

  if (displayNameInput) displayNameInput.value = user.displayName;
  if (usernameInput) usernameInput.value = user.username;
}

async function loadUserLibrary() {
  try {
    const [stories, images, videos] = await Promise.all([
      api.getStories(),
      api.getImages(),
      api.getVideos()
    ]);

    const myStories = stories.filter((item) => item.author?._id === currentUser?._id);
    const myImages = images.filter((item) => item.owner?._id === currentUser?._id);
    const myVideos = videos.filter((item) => item.owner?._id === currentUser?._id);

    renderList("profile-stories-list", myStories, "story", "Read", "/story.html?id=");
    renderList("profile-images-list", myImages, "image", "View", "#");
    renderList("profile-videos-list", myVideos, "video", "Watch", "#");
  } catch (err) {
    console.error("Failed to load profile library", err);
  }
}

function renderList(containerId, items, type, actionText, actionHref) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!items || items.length === 0) {
    container.innerHTML = `<div class="text-xs text-slate-400 font-bold">No ${type === "story" ? "stories" : type === "image" ? "images" : "videos"} yet.</div>`;
    return;
  }

  container.innerHTML = items.map((item) => {
    const title = item.title || item.displayName || "Untitled";
    const desc = item.description || "";
    const action = type === "story"
      ? `<a href="story.html?id=${item._id}" class="text-[10px] font-black text-purple-700">${actionText}</a>`
      : `<button class="text-[10px] font-black text-pink-600">${actionText}</button>`;
    return `
      <div class="flex items-center justify-between rounded-xl border border-slate-200 bg-white/90 px-3 py-2">
        <div class="min-w-0">
          <div class="truncate text-[11px] font-extrabold text-slate-800">${title}</div>
          <div class="truncate text-[10px] text-slate-500">${desc}</div>
        </div>
        <div class="flex items-center gap-2">
          ${action}
          <button class="delete-item-btn text-[10px] font-black text-rose-600" data-type="${type}" data-id="${item._id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");

  container.querySelectorAll(".delete-item-btn").forEach((btn) => {
    btn.onclick = async () => {
      if (!confirm("Delete this item?")) return;
      showLoader();
      try {
        if (btn.dataset.type === "story") await api.deleteStory(btn.dataset.id);
        if (btn.dataset.type === "image") await api.deleteImage(btn.dataset.id);
        if (btn.dataset.type === "video") await api.deleteVideo(btn.dataset.id);
        await loadUserLibrary();
      } catch (err) {
        alert(err.message);
      } finally {
        hideLoader();
      }
    };
  });
}

document.addEventListener("authLoaded", async (e) => {
  const { backendUser } = e.detail;
  if (!backendUser) return;
  populateProfile(backendUser);
  await loadUserLibrary();
});

document.addEventListener("DOMContentLoaded", () => {
  const avatarInput = document.getElementById("avatar-input");
  const avatarImg = document.getElementById("profile-avatar");
  const profileForm = document.getElementById("profile-form");
  const displayNameInput = document.getElementById("display-name-input");
  const passwordBtn = document.getElementById("password-reset-btn");

  if (avatarInput && avatarImg) {
    avatarInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        selectedAvatarFile = file;
        const reader = new FileReader();
        reader.onload = (event) => {
          avatarImg.src = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  if (passwordBtn) {
    passwordBtn.onclick = () => {
      alert("Password reset / security management is handled by Clerk. Please use the sign-in popup to manage your account settings.");
    };
  }

  if (profileForm) {
    profileForm.onsubmit = async (e) => {
      e.preventDefault();
      showLoader();

      const newName = displayNameInput.value.trim();

      try {
        let response;
        if (selectedAvatarFile) {
          const formData = new FormData();
          formData.append("displayName", newName);
          formData.append("avatar", selectedAvatarFile);
          response = await api.updateProfile(formData);
        } else {
          response = await api.updateProfile({ displayName: newName });
        }

        alert("Yay! Profile settings updated successfully! ✨");
        selectedAvatarFile = null;
        populateProfile(response);
        window.location.reload();
      } catch (err) {
        alert("Oh no! Failed to save changes: " + err.message);
      } finally {
        hideLoader();
      }
    };
  }
});
