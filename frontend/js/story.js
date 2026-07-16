// Story & Chapters Controller (Reader interface, Creation, Editing, Cascading deletion)
import { api } from "./api.js";
import { showLoader, hideLoader } from "./app.js";

const urlParams = new URLSearchParams(window.location.search);
const storyId = urlParams.get("id");

let currentStory = null;
let currentChapters = [];
let currentReaderIndex = -1;
let userRole = null;
let currentUserId = null;

if (!storyId) {
  window.location.href = "index.html";
}

document.addEventListener("authLoaded", async (e) => {
  const { backendUser } = e.detail;
  
  if (backendUser) {
    userRole = backendUser.role;
    currentUserId = backendUser._id;
  }
  
  await loadStoryDetails();
});

// Checks if the user is allowed to edit this story
function hasManagePermissions() {
  if (!currentStory) return false;
  if (userRole === "Admin") return true;
  
  const authorId = currentStory.author?._id;
  if (currentUserId === authorId) return true;
  
  if (userRole === "Security") {
    // Security can manage content owned by Content Creators
    const authorRole = currentStory.author?.role || "Content Creator";
    if (authorRole === "Content Creator") return true;
  }
  return false;
}

// Fetch story and chapters index
async function loadStoryDetails() {
  showLoader();
  try {
    const data = await api.getStory(storyId);
    currentStory = data.story;
    currentChapters = data.chapters;
    
    renderStoryDetails();
    renderChaptersList();
  } catch (err) {
    console.error(err);
    alert("Error loading story: " + err.message);
    window.location.href = "index.html";
  } finally {
    hideLoader();
  }
}

// Story Details UI renderer
function renderStoryDetails() {
  const container = document.getElementById("story-details-card");
  if (!container) return;
  
  const fallbackImage = "https://api.dicebear.com/7.x/shapes/svg?seed=" + currentStory.title;
  const isAllowed = hasManagePermissions();
  
  let controls = "";
  if (isAllowed) {
    controls = `
      <div class="flex space-x-2 mt-4">
        <button id="edit-story-btn" class="chibi-btn chibi-btn-yellow px-4 py-2 text-xs">Edit Story Info</button>
        <button id="delete-story-btn" class="chibi-btn bg-rose-400 hover:bg-rose-500 text-white border-2 border-slate-700 shadow-md px-4 py-2 text-xs">Delete Story</button>
      </div>
    `;
    
    // Show Add Chapter button
    const addBtn = document.getElementById("add-chapter-btn");
    if (addBtn) addBtn.classList.remove("hidden");
  }
  
  container.innerHTML = `
    <img class="w-full md:w-48 h-48 object-cover rounded-2xl border-4 border-slate-700 shadow-md" src="${currentStory.thumbnailUrl || fallbackImage}" alt="${currentStory.title}" />
    <div class="flex-1 flex flex-col justify-between">
      <div>
        <h1 class="text-3xl font-extrabold text-purple-950 font-chibi leading-tight mb-2">${currentStory.title}</h1>
        <p class="text-xs text-purple-500 font-bold mb-4 flex items-center space-x-1.5">
          <span>👑</span> <span>by ${currentStory.author?.displayName || "Unknown"} (${currentStory.author?.role || "User"})</span>
        </p>
        <p class="text-sm text-slate-600 font-medium leading-relaxed">${currentStory.description}</p>
      </div>
      ${controls}
    </div>
  `;
  
  // Attach events
  if (isAllowed) {
    document.getElementById("edit-story-btn").onclick = openEditStoryModal;
    document.getElementById("delete-story-btn").onclick = handleDeleteStory;
  }
}

// Chapters Index UI renderer
function renderChaptersList() {
  const container = document.getElementById("chapters-list");
  if (!container) return;
  
  if (currentChapters.length === 0) {
    container.innerHTML = `<div class="text-center py-12 text-slate-400 font-bold font-chibi">No chapters published yet. Stay tuned! ✨</div>`;
    return;
  }
  
  container.innerHTML = "";
  const isAllowed = hasManagePermissions();
  
  currentChapters.forEach((chapter, idx) => {
    const div = document.createElement("div");
    div.className = "flex items-center justify-between p-4 rounded-2xl border-2 border-slate-700 bg-white hover:bg-pink-50/20 transition-all";
    
    let actionButtons = "";
    if (isAllowed) {
      actionButtons = `
        <button class="edit-chap-btn bg-amber-100 hover:bg-amber-200 border-2 border-slate-700 text-slate-800 font-extrabold px-3 py-1.5 rounded-xl mr-1.5" data-idx="${idx}">Edit</button>
        <button class="delete-chap-btn bg-rose-100 hover:bg-rose-200 border-2 border-slate-700 text-rose-700 font-extrabold px-3 py-1.5 rounded-xl mr-1.5" data-id="${chapter._id}">Delete</button>
      `;
    }
    
    div.innerHTML = `
      <div class="flex items-center space-x-4">
        <span class="text-2xl font-black font-chibi text-pink-300">#${idx + 1}</span>
        <div>
          <h3 class="text-base font-extrabold text-slate-800 font-chibi">${chapter.title}</h3>
          <p class="text-xs text-slate-400 font-bold">${chapter.description || "Reading details..."}</p>
        </div>
      </div>
      <div class="flex items-center">
        ${actionButtons}
        <button class="read-chap-btn chibi-btn chibi-btn-pink px-4 py-2 text-xs" data-idx="${idx}">Read Now</button>
      </div>
    `;
    container.appendChild(div);
  });
  
  // Attach Event Listeners
  container.querySelectorAll(".read-chap-btn").forEach(btn => {
    btn.onclick = () => openReader(parseInt(btn.dataset.idx));
  });
  
  if (isAllowed) {
    container.querySelectorAll(".edit-chap-btn").forEach(btn => {
      btn.onclick = () => openEditChapterModal(parseInt(btn.dataset.idx));
    });
    container.querySelectorAll(".delete-chap-btn").forEach(btn => {
      btn.onclick = () => handleDeleteChapter(btn.dataset.id);
    });
  }
}

// ---------------- READER FLOW ----------------
function openReader(idx) {
  currentReaderIndex = idx;
  const chapter = currentChapters[idx];
  
  const overlay = document.getElementById("reader-overlay");
  const storyTitle = document.getElementById("reader-story-title");
  const chapterTitle = document.getElementById("reader-chapter-title");
  const contentBody = document.getElementById("reader-content-body");
  const pageNum = document.getElementById("reader-page-number");
  
  if (!overlay || !chapter) return;
  
  storyTitle.textContent = currentStory.title;
  chapterTitle.textContent = `${idx + 1}. ${chapter.title}`;
  
  // Load chapter content dynamically
  contentBody.innerHTML = `<div class="text-center font-bold font-chibi text-orange-600 animate-pulse mt-8">Opening chapter...</div>`;
  overlay.classList.remove("hidden");
  
  api.getChapter(chapter._id).then(fullChapter => {
    // Support rich format elements directly (div.innerHTML)
    contentBody.innerHTML = fullChapter.content || "";
  }).catch(err => {
    contentBody.innerHTML = `<p class="text-rose-500 font-bold">Failed to load content: ${err.message}</p>`;
  });
  
  // Update nav buttons
  const prevBtn = document.getElementById("reader-prev-btn");
  const nextBtn = document.getElementById("reader-next-btn");
  
  if (idx === 0) {
    prevBtn.setAttribute("disabled", "true");
    prevBtn.classList.add("opacity-50", "cursor-not-allowed");
  } else {
    prevBtn.removeAttribute("disabled");
    prevBtn.classList.remove("opacity-50", "cursor-not-allowed");
  }
  
  if (idx === currentChapters.length - 1) {
    nextBtn.setAttribute("disabled", "true");
    nextBtn.classList.add("opacity-50", "cursor-not-allowed");
  } else {
    nextBtn.removeAttribute("disabled");
    nextBtn.classList.remove("opacity-50", "cursor-not-allowed");
  }
  
  pageNum.textContent = `Chapter ${idx + 1} of ${currentChapters.length}`;
}

// ---------------- STORY EDIT/DELETE FLOW ----------------
function openEditStoryModal() {
  const modal = document.getElementById("edit-story-modal");
  document.getElementById("edit-story-title").value = currentStory.title;
  document.getElementById("edit-story-desc").value = currentStory.description;
  modal.classList.remove("hidden");
}

async function handleDeleteStory() {
  if (!confirm("Are you sure you want to DELETE this story book and all its chapters? This is irreversible!")) return;
  showLoader();
  try {
    await api.deleteStory(storyId);
    alert("Story successfully deleted!");
    window.location.href = "index.html";
  } catch (err) {
    alert("Delete failed: " + err.message);
    hideLoader();
  }
}

// ---------------- CHAPTER CREATE/EDIT FLOW ----------------
function openAddChapterModal() {
  document.getElementById("chapter-modal-title").textContent = "Add Story Chapter";
  document.getElementById("chapter-submit-btn").textContent = "Add Chapter Book ✨";
  document.getElementById("edit-chapter-id").value = "";
  
  document.getElementById("chapter-title").value = "";
  document.getElementById("chapter-desc").value = "";
  document.getElementById("chapter-content").value = "";
  document.getElementById("chapter-thumb").value = "";
  
  document.getElementById("chapter-modal").classList.remove("hidden");
}

function openEditChapterModal(idx) {
  const chapter = currentChapters[idx];
  
  document.getElementById("chapter-modal-title").textContent = "Edit Story Chapter";
  document.getElementById("chapter-submit-btn").textContent = "Save Chapter Changes ✨";
  document.getElementById("edit-chapter-id").value = chapter._id;
  
  document.getElementById("chapter-title").value = chapter.title;
  document.getElementById("chapter-desc").value = chapter.description || "";
  
  // Retrieve full chapter contents to edit
  showLoader();
  api.getChapter(chapter._id).then(fullChapter => {
    document.getElementById("chapter-content").value = fullChapter.content || "";
    document.getElementById("chapter-modal").classList.remove("hidden");
  }).catch(err => {
    alert("Failed to load chapter content for editing: " + err.message);
  }).finally(hideLoader);
}

async function handleDeleteChapter(chapId) {
  if (!confirm("Are you sure you want to delete this chapter?")) return;
  showLoader();
  try {
    await api.deleteChapter(chapId);
    alert("Chapter deleted!");
    await loadStoryDetails();
  } catch (err) {
    alert("Failed to delete chapter: " + err.message);
    hideLoader();
  }
}

// Bind standard events
document.addEventListener("DOMContentLoaded", () => {
  // Reader controls
  const overlay = document.getElementById("reader-overlay");
  const readerClose = document.getElementById("reader-close-btn");
  const readerPrev = document.getElementById("reader-prev-btn");
  const readerNext = document.getElementById("reader-next-btn");
  
  if (readerClose) readerClose.onclick = () => overlay.classList.add("hidden");
  if (readerPrev) {
    readerPrev.onclick = () => {
      if (currentReaderIndex > 0) openReader(currentReaderIndex - 1);
    };
  }
  if (readerNext) {
    readerNext.onclick = () => {
      if (currentReaderIndex < currentChapters.length - 1) openReader(currentReaderIndex + 1);
    };
  }
  
  // Edit Story bindings
  const editStoryModal = document.getElementById("edit-story-modal");
  const editStoryClose = document.getElementById("edit-story-close");
  const editStoryForm = document.getElementById("edit-story-form");
  
  if (editStoryClose) editStoryClose.onclick = () => editStoryModal.classList.add("hidden");
  if (editStoryForm) {
    editStoryForm.onsubmit = async (e) => {
      e.preventDefault();
      showLoader();
      
      const formData = new FormData();
      formData.append("title", document.getElementById("edit-story-title").value);
      formData.append("description", document.getElementById("edit-story-desc").value);
      
      const file = document.getElementById("edit-story-thumb").files[0];
      if (file) formData.append("thumbnail", file);
      
      try {
        await api.updateStory(storyId, formData);
        alert("Story details updated!");
        editStoryModal.classList.add("hidden");
        await loadStoryDetails();
      } catch (err) {
        alert("Failed to update story: " + err.message);
        hideLoader();
      }
    };
  }
  
  // Chapter form modal trigger
  const addChapterBtn = document.getElementById("add-chapter-btn");
  const chapModal = document.getElementById("chapter-modal");
  const chapModalClose = document.getElementById("chapter-modal-close");
  const chapForm = document.getElementById("chapter-form");
  
  if (addChapterBtn) addChapterBtn.onclick = openAddChapterModal;
  if (chapModalClose) chapModalClose.onclick = () => chapModal.classList.add("hidden");
  
  if (chapForm) {
    chapForm.onsubmit = async (e) => {
      e.preventDefault();
      showLoader();
      
      const chapId = document.getElementById("edit-chapter-id").value;
      
      const formData = new FormData();
      formData.append("title", document.getElementById("chapter-title").value);
      formData.append("description", document.getElementById("chapter-desc").value);
      formData.append("content", document.getElementById("chapter-content").value);
      
      const file = document.getElementById("chapter-thumb").files[0];
      if (file) formData.append("thumbnail", file);
      
      try {
        if (chapId) {
          // Edit existing chapter
          await api.updateChapter(chapId, formData);
          alert("Chapter details updated!");
        } else {
          // Add new chapter
          await api.createChapter(storyId, formData);
          alert("Chapter added successfully!");
        }
        
        chapModal.classList.add("hidden");
        await loadStoryDetails();
      } catch (err) {
        alert("Failed to process chapter: " + err.message);
        hideLoader();
      }
    };
  }
});
