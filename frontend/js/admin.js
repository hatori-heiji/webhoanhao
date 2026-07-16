// Admin Panel Controller
import { api } from "./api.js";
import { showLoader, hideLoader } from "./app.js";

let allUsers = [];
let activeTab = "users";

document.addEventListener("authLoaded", async (e) => {
  const { backendUser } = e.detail;
  if (!backendUser || backendUser.role !== "Admin") return;
  
  // Fetch initial data
  await refreshUserList();
  await refreshContentModeration();
});

// Refresh functions
async function refreshUserList() {
  try {
    allUsers = await api.getAdminUsers();
    renderUsersTable();
  } catch (err) {
    console.error("Failed to load users:", err);
  }
}

async function refreshContentModeration() {
  try {
    const stories = await api.getStories();
    const images = await api.getImages();
    const videos = await api.getVideos();
    
    renderModerationList("stories", stories);
    renderModerationList("images", images);
    renderModerationList("videos", videos);
  } catch (err) {
    console.error("Failed to load moderation content:", err);
  }
}

// User management table renderer
function renderUsersTable() {
  const body = document.getElementById("users-table-body");
  if (!body) return;
  
  const searchText = document.getElementById("user-search")?.value.toLowerCase() || "";
  const roleFilter = document.getElementById("user-role-filter")?.value || "";
  
  const filteredUsers = allUsers.filter(u => {
    const nameMatch = u.displayName.toLowerCase().includes(searchText) || u.username.toLowerCase().includes(searchText);
    const roleMatch = roleFilter === "" || u.role === roleFilter;
    return nameMatch && roleMatch;
  });
  
  if (filteredUsers.length === 0) {
    body.innerHTML = `<tr><td colspan="5" class="p-8 text-center text-slate-400 font-bold font-chibi">No matching users found...</td></tr>`;
    return;
  }
  
  body.innerHTML = "";
  filteredUsers.forEach(user => {
    const tr = document.createElement("tr");
    tr.className = "border-b border-slate-100 hover:bg-slate-50 transition-colors";
    
    // Status text
    const statusText = user.isBanned 
      ? `<span class="bg-red-100 text-red-700 border border-red-200 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">Banned</span>`
      : `<span class="bg-green-100 text-green-700 border border-green-200 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">Active</span>`;
      
    // Role selection options
    const roles = ["Admin", "Security", "Content Creator"];
    const options = roles.map(r => `<option value="${r}" ${user.role === r ? "selected" : ""}>${r}</option>`).join("");
    
    tr.innerHTML = `
      <td class="p-4 flex items-center space-x-3">
        <img class="w-8 h-8 rounded-full border-2 border-slate-700 object-cover" src="${user.avatar || 'https://api.dicebear.com/7.x/bottts/svg'}" />
        <span class="font-extrabold text-slate-800 font-chibi">${user.displayName}</span>
      </td>
      <td class="p-4 text-slate-500">@${user.username}</td>
      <td class="p-4">
        <select class="role-selector px-2 py-1 rounded-lg border-2 border-slate-700 bg-white font-bold focus:outline-none focus:border-purple-600 text-xs" data-uid="${user._id}">
          ${options}
        </select>
      </td>
      <td class="p-4">${statusText}</td>
      <td class="p-4 text-right flex justify-end space-x-1.5">
        ${user.isBanned 
          ? `<button class="unban-btn chibi-btn chibi-btn-blue px-3 py-1 text-[10px]" data-uid="${user._id}">Unban</button>`
          : `<button class="ban-btn chibi-btn chibi-btn-yellow px-3 py-1 text-[10px]" data-uid="${user._id}">Ban</button>`
        }
        <button class="delete-btn chibi-btn bg-red-400 hover:bg-red-500 text-white px-3 py-1 text-[10px]" data-uid="${user._id}">Delete</button>
      </td>
    `;
    body.appendChild(tr);
  });
  
  // Attach Table Actions
  body.querySelectorAll(".role-selector").forEach(sel => {
    sel.onchange = async () => {
      showLoader();
      try {
        await api.updateUserRole(sel.dataset.uid, sel.value);
        alert("User role updated successfully! ✨");
        await refreshUserList();
      } catch (err) {
        alert("Failed to update role: " + err.message);
        await refreshUserList(); // reset view
      } finally {
        hideLoader();
      }
    };
  });
  
  body.querySelectorAll(".ban-btn").forEach(btn => {
    btn.onclick = async () => {
      if (!confirm("Are you sure you want to ban this user?")) return;
      showLoader();
      try {
        await api.banUser(btn.dataset.uid);
        alert("User has been banned!");
        await refreshUserList();
      } catch (err) {
        alert("Failed to ban user: " + err.message);
      } finally {
        hideLoader();
      }
    };
  });
  
  body.querySelectorAll(".unban-btn").forEach(btn => {
    btn.onclick = async () => {
      showLoader();
      try {
        await api.unbanUser(btn.dataset.uid);
        alert("User has been unbanned!");
        await refreshUserList();
      } catch (err) {
        alert("Failed to unban user: " + err.message);
      } finally {
        hideLoader();
      }
    };
  });
  
  body.querySelectorAll(".delete-btn").forEach(btn => {
    btn.onclick = async () => {
      if (!confirm("CRITICAL WARNING: This will permanently delete this user account document. Proceed?")) return;
      showLoader();
      try {
        await api.deleteUser(btn.dataset.uid);
        alert("User deleted!");
        await refreshUserList();
      } catch (err) {
        alert("Failed to delete user: " + err.message);
      } finally {
        hideLoader();
      }
    };
  });
}

// Moderation list renderer
function renderModerationList(type, items) {
  const container = document.getElementById(`mod-${type}-list`);
  if (!container) return;
  
  if (items.length === 0) {
    container.innerHTML = `<div class="text-xs text-slate-400 font-bold p-4 text-center">No content found</div>`;
    return;
  }
  
  container.innerHTML = "";
  items.forEach(item => {
    const div = document.createElement("div");
    div.className = "flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-white hover:border-purple-300 transition-all text-[11px]";
    
    const displayTitle = item.title.length > 20 ? item.title.substring(0, 20) + "..." : item.title;
    
    div.innerHTML = `
      <div class="flex flex-col">
        <span class="font-extrabold text-slate-800">${displayTitle}</span>
        <span class="text-[9px] text-slate-400">by ${item.author?.displayName || item.owner?.displayName || "Unknown"}</span>
      </div>
      <button class="delete-content-btn bg-rose-100 hover:bg-rose-200 border-2 border-rose-300 text-rose-700 px-2 py-0.5 rounded-lg font-bold" data-id="${item._id}">
        Delete
      </button>
    `;
    container.appendChild(div);
  });
  
  // Attach delete listeners
  container.querySelectorAll(".delete-content-btn").forEach(btn => {
    btn.onclick = async () => {
      if (!confirm("Are you sure you want to delete this content? This cannot be undone!")) return;
      showLoader();
      const itemId = btn.dataset.id;
      try {
        if (type === "stories") {
          await api.deleteStory(itemId);
        } else if (type === "images") {
          await api.deleteImage(itemId);
        } else if (type === "videos") {
          await api.deleteVideo(itemId);
        }
        alert("Content deleted successfully! 🛡️");
        await refreshContentModeration();
      } catch (err) {
        alert("Failed to delete content: " + err.message);
      } finally {
        hideLoader();
      }
    };
  });
}

// Config tabs switching
document.addEventListener("DOMContentLoaded", () => {
  const tabUsers = document.getElementById("admin-tab-users");
  const tabContent = document.getElementById("admin-tab-content");
  
  const sectionUsers = document.getElementById("section-users");
  const sectionContent = document.getElementById("section-content");
  
  const searchInput = document.getElementById("user-search");
  const roleSelect = document.getElementById("user-role-filter");
  
  if (tabUsers && tabContent) {
    tabUsers.onclick = () => {
      tabUsers.className = "py-3 px-6 font-bold text-purple-900 border-b-4 border-purple-600 transition-all font-chibi";
      tabContent.className = "py-3 px-6 font-bold text-slate-500 hover:text-purple-700 border-b-4 border-transparent transition-all font-chibi";
      sectionUsers.classList.remove("hidden");
      sectionContent.classList.add("hidden");
      activeTab = "users";
    };
    
    tabContent.onclick = () => {
      tabContent.className = "py-3 px-6 font-bold text-purple-900 border-b-4 border-purple-600 transition-all font-chibi";
      tabUsers.className = "py-3 px-6 font-bold text-slate-500 hover:text-purple-700 border-b-4 border-transparent transition-all font-chibi";
      sectionContent.classList.remove("hidden");
      sectionUsers.classList.add("hidden");
      activeTab = "content";
    };
  }
  
  // Real-time search/filter binds
  if (searchInput) {
    searchInput.oninput = renderUsersTable;
  }
  if (roleSelect) {
    roleSelect.onchange = renderUsersTable;
  }
});
