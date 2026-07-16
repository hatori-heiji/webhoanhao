// Create Page Logic (Story creation, Image & Video upload forms)
import { api } from "./api.js";
import { showLoader, hideLoader } from "./app.js";

document.addEventListener("DOMContentLoaded", () => {
  // Tabs setup
  const tabStory = document.getElementById("tab-story");
  const tabImage = document.getElementById("tab-image");
  const tabVideo = document.getElementById("tab-video");

  const formStory = document.getElementById("form-story");
  const formImage = document.getElementById("form-image");
  const formVideo = document.getElementById("form-video");

  function switchTab(activeBtn, activeForm) {
    [tabStory, tabImage, tabVideo].forEach(btn => {
      btn.className = "py-3 px-6 text-sm md:text-base font-bold text-slate-500 hover:text-purple-700 border-b-4 border-transparent transition-all font-chibi";
    });
    [formStory, formImage, formVideo].forEach(form => {
      form.classList.add("hidden");
    });

    activeBtn.className = "py-3 px-6 text-sm md:text-base font-bold text-purple-900 border-b-4 border-purple-600 transition-all font-chibi";
    activeForm.classList.remove("hidden");
  }

  if (tabStory && tabImage && tabVideo) {
    tabStory.onclick = () => switchTab(tabStory, formStory);
    tabImage.onclick = () => switchTab(tabImage, formImage);
    tabVideo.onclick = () => switchTab(tabVideo, formVideo);
  }

  // Previews for Image files
  const fileInputs = document.querySelectorAll(".file-input");
  fileInputs.forEach(input => {
    input.addEventListener("change", (e) => {
      const file = e.target.files[0];
      const previewText = input.nextElementSibling;
      const previewImg = previewText.nextElementSibling;

      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          previewText.classList.add("hidden");
          previewImg.src = event.target.result;
          previewImg.classList.remove("hidden");
        };
        reader.readAsDataURL(file);
      } else {
        previewText.classList.remove("hidden");
        previewImg.classList.add("hidden");
        previewImg.src = "";
      }
    });
  });

  // Preview for Video files
  const videoInput = document.querySelector(".file-input-video");
  if (videoInput) {
    videoInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      const previewText = videoInput.nextElementSibling;
      const filenameDiv = previewText.nextElementSibling;

      if (file) {
        previewText.classList.add("hidden");
        filenameDiv.textContent = `Selected: ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
        filenameDiv.classList.remove("hidden");
      } else {
        previewText.classList.remove("hidden");
        filenameDiv.classList.add("hidden");
        filenameDiv.textContent = "";
      }
    });
  }

  // Form Submissions
  // 1. Create Story
  if (formStory) {
    formStory.onsubmit = async (e) => {
      e.preventDefault();
      showLoader();
      
      const formData = new FormData(formStory);
      try {
        const res = await api.createStory(formData);
        alert("Yay! Your story was created successfully! ✨");
        window.location.href = `story.html?id=${res.id}`;
      } catch (err) {
        alert("Oh no! Failed to create story: " + err.message);
      } finally {
        hideLoader();
      }
    };
  }

  // 2. Upload Image
  if (formImage) {
    formImage.onsubmit = async (e) => {
      e.preventDefault();
      showLoader();
      
      const formData = new FormData(formImage);
      try {
        await api.uploadImage(formData);
        alert("Awesome! Your fanart is now published! 🎨");
        window.location.href = "index.html";
      } catch (err) {
        alert("Oh no! Failed to upload artwork: " + err.message);
      } finally {
        hideLoader();
      }
    };
  }

  // 3. Upload Video
  if (formVideo) {
    formVideo.onsubmit = async (e) => {
      e.preventDefault();
      showLoader();
      
      const formData = new FormData(formVideo);
      try {
        await api.uploadVideo(formData);
        alert("Woohoo! Your video is published! 🎬");
        window.location.href = "index.html";
      } catch (err) {
        alert("Oh no! Failed to upload video: " + err.message);
      } finally {
        hideLoader();
      }
    };
  }
});
