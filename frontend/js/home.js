// Home Page Carousel & Stacking Cards Logic
import { api } from "./api.js";

// Carousels state
let heroIndex = 0;
let heroSlides = [];

// Stacking Carousels states
const carouselStates = {
  stories: { index: 0, items: [] },
  images: { index: 0, items: [] },
  videos: { index: 0, items: [] }
};

// 3D Stacking Card Layout Renderer
function updateStackedCarousel(type) {
  const container = document.getElementById(`${type}-carousel-container`);
  if (!container) return;
  
  const state = carouselStates[type];
  const items = state.items;
  const currentIndex = state.index;
  const n = items.length;
  
  if (n === 0) {
    container.innerHTML = `<div class="text-slate-400 font-bold text-center mt-16 font-chibi">No uploads found ✨</div>`;
    return;
  }
  
  container.innerHTML = "";
  
  items.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = `stacked-card chibi-card p-4 flex flex-col bg-white border border-pink-100`;
    
    // Assign position classes
    if (idx === currentIndex) {
      card.classList.add("active");
    } else if (idx === (currentIndex - 1 + n) % n) {
      card.classList.add("prev");
    } else if (idx === (currentIndex + 1) % n) {
      card.classList.add("next");
    } else {
      // Hide card on left or right depending on proximity
      const distanceRight = (idx - currentIndex + n) % n;
      const distanceLeft = (currentIndex - idx + n) % n;
      if (distanceLeft < distanceRight) {
        card.classList.add("hidden-left");
      } else {
        card.classList.add("hidden-right");
      }
    }
    
    // HTML templates depending on content type
    let cardContent = "";
    const fallbackImage = "https://api.dicebear.com/7.x/shapes/svg?seed=" + (item.title || "chibi");
    
    if (type === "stories") {
      cardContent = `
        <img class="w-full h-[150px] object-cover rounded-xl border-2 border-pink-100 mb-2.5" src="${item.thumbnailUrl || fallbackImage}" alt="${item.title}" />
        <h3 class="text-base font-extrabold text-purple-900 truncate font-chibi mb-0.5">${item.title}</h3>
        <p class="text-[10px] text-purple-500 font-bold mb-1.5 flex items-center space-x-1">
          <span>👑</span> <span>by ${item.author?.displayName || "Unknown"}</span>
        </p>
        <p class="text-xs text-slate-500 line-clamp-3 overflow-hidden leading-relaxed mb-auto">${item.description || ""}</p>
        <a href="story.html?id=${item._id}" class="chibi-btn chibi-btn-pink text-center w-full py-2 mt-3 text-xs">Read Now ✨</a>
      `;
    } else if (type === "images") {
      cardContent = `
        <img class="w-full h-[180px] object-cover rounded-xl border-2 border-pink-100 mb-2.5" src="${item.imageUrl || fallbackImage}" alt="${item.title}" />
        <h3 class="text-base font-extrabold text-pink-700 truncate font-chibi mb-0.5">${item.title}</h3>
        <p class="text-xs text-slate-500 line-clamp-2 overflow-hidden leading-relaxed mb-auto">${item.description || ""}</p>
        <button class="chibi-btn chibi-btn-blue w-full py-2 mt-3 text-xs view-image-btn" data-url="${item.imageUrl}" data-title="${item.title}" data-desc="${item.description}">View Now ✨</button>
      `;
    } else if (type === "videos") {
      cardContent = `
        <img class="w-full h-[180px] object-cover rounded-xl border-2 border-pink-100 mb-2.5" src="${item.thumbnailUrl || fallbackImage}" alt="${item.title}" />
        <h3 class="text-base font-extrabold text-indigo-700 truncate font-chibi mb-0.5">${item.title}</h3>
        <p class="text-xs text-slate-500 line-clamp-2 overflow-hidden leading-relaxed mb-auto">${item.description || ""}</p>
        <button class="chibi-btn chibi-btn-purple w-full py-2 mt-3 text-xs view-video-btn" data-url="${item.videoUrl}" data-title="${item.title}">Watch Now 🎬</button>
      `;
    }
    
    card.innerHTML = cardContent;
    container.appendChild(card);
  });
  
  // Attach Lightbox & Video Player Triggers
  const imageBtns = container.querySelectorAll(".view-image-btn");
  imageBtns.forEach(btn => {
    btn.onclick = () => showImageModal(btn.dataset.url, btn.dataset.title, btn.dataset.desc);
  });
  
  const videoBtns = container.querySelectorAll(".view-video-btn");
  videoBtns.forEach(btn => {
    btn.onclick = () => showVideoModal(btn.dataset.url, btn.dataset.title);
  });
}

// Lightbox Modal for Full Image View
function showImageModal(url, title, description) {
  const modal = document.createElement("div");
  modal.className = "fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in";
  modal.innerHTML = `
    <div class="chibi-card max-w-2xl w-full bg-white border-pink-300 p-6 flex flex-col relative max-h-[90vh]">
      <button class="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-pink-400 hover:bg-pink-500 text-white font-black border-2 border-white shadow-md flex items-center justify-center close-btn">×</button>
      <div class="w-full overflow-hidden rounded-xl border-2 border-pink-100 mb-4 bg-slate-50 flex items-center justify-center">
        <img class="max-h-[50vh] object-contain max-w-full" src="${url}" alt="${title}" />
      </div>
      <h2 class="text-2xl text-purple-900 font-extrabold font-chibi mb-2">${title}</h2>
      <p class="text-slate-600 text-sm overflow-y-auto leading-relaxed max-h-[15vh]">${description || "No description provided."}</p>
    </div>
  `;
  document.body.appendChild(modal);
  
  const close = () => { modal.remove(); };
  modal.querySelector(".close-btn").onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };
}

// Video Player Modal
function showVideoModal(url, title) {
  const modal = document.createElement("div");
  modal.className = "fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in";
  modal.innerHTML = `
    <div class="chibi-card max-w-3xl w-full bg-white border-indigo-300 p-6 flex flex-col relative max-h-[95vh]">
      <button class="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-indigo-400 hover:bg-indigo-500 text-white font-black border-2 border-white shadow-md flex items-center justify-center close-btn">×</button>
      <div class="w-full overflow-hidden rounded-xl border-2 border-indigo-100 mb-4 bg-black flex items-center justify-center">
        <video class="w-full max-h-[60vh] rounded-xl object-contain" controls autoplay src="${url}"></video>
      </div>
      <h2 class="text-2xl text-indigo-900 font-extrabold font-chibi mb-2">${title}</h2>
    </div>
  `;
  document.body.appendChild(modal);
  
  const close = () => { modal.remove(); };
  modal.querySelector(".close-btn").onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };
}

// Hero Carousel Render
function renderHeroCarousel() {
  const track = document.getElementById("hero-carousel-track");
  if (!track) return;
  
  if (heroSlides.length === 0) {
    return; // Show default slide
  }
  
  track.innerHTML = "";
  heroSlides.forEach((slide) => {
    const div = document.createElement("div");
    div.className = "w-full flex-shrink-0 h-full relative flex items-end justify-start p-6 md:p-12 text-white bg-cover bg-center";
    div.style.backgroundImage = `linear-gradient(to top, rgba(30, 20, 40, 0.95) 0%, rgba(30, 20, 40, 0.4) 40%, rgba(30, 20, 40, 0.1) 100%), url('${slide.imageUrl}')`;
    
    div.innerHTML = `
      <div class="max-w-lg mb-6">
        <span class="bg-pink-400 text-white text-xs font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider font-chibi">Featured Artwork 🎨</span>
        <h2 class="text-2xl md:text-4xl font-extrabold font-chibi text-white drop-shadow mt-3 mb-2">${slide.title}</h2>
        <p class="text-xs md:text-sm text-pink-100 font-semibold drop-shadow line-clamp-2">${slide.description || ""}</p>
      </div>
    `;
    track.appendChild(div);
  });
}

function updateHeroCarouselPosition() {
  const track = document.getElementById("hero-carousel-track");
  if (!track || heroSlides.length === 0) return;
  
  track.style.transform = `translateX(-${heroIndex * 100}%)`;
}

// Bind events & trigger API fetches
document.addEventListener("authLoaded", async () => {
  try {
    // 1. Fetch Stories
    const stories = await api.getStories();
    carouselStates.stories.items = stories;
    updateStackedCarousel("stories");
    
    // 2. Fetch Images
    const images = await api.getImages();
    carouselStates.images.items = images;
    updateStackedCarousel("images");
    
    // 3. Fetch Videos
    const videos = await api.getVideos();
    carouselStates.videos.items = videos;
    updateStackedCarousel("videos");
    
    // 4. Set Hero Carousel slides using the images
    heroSlides = images.slice(0, 5); // Use up to 5 featured images
    renderHeroCarousel();
    
  } catch (err) {
    console.error("Error loading home page content:", err);
  }
});

// Configure button clicks
document.addEventListener("DOMContentLoaded", () => {
  // Hero Carousel
  const prevHero = document.getElementById("hero-prev");
  const nextHero = document.getElementById("hero-next");
  
  if (prevHero && nextHero) {
    prevHero.onclick = () => {
      if (heroSlides.length === 0) return;
      heroIndex = (heroIndex - 1 + heroSlides.length) % heroSlides.length;
      updateHeroCarouselPosition();
    };
    nextHero.onclick = () => {
      if (heroSlides.length === 0) return;
      heroIndex = (heroIndex + 1) % heroSlides.length;
      updateHeroCarouselPosition();
    };
    
    // Auto slide every 6 seconds
    setInterval(() => {
      if (heroSlides.length > 0) {
        heroIndex = (heroIndex + 1) % heroSlides.length;
        updateHeroCarouselPosition();
      }
    }, 6000);
  }
  
  // Setup Stacking Carousels navigation bindings
  const setupNav = (type) => {
    const prev = document.getElementById(`${type}-prev`);
    const next = document.getElementById(`${type}-next`);
    
    if (prev && next) {
      prev.onclick = () => {
        const state = carouselStates[type];
        if (state.items.length === 0) return;
        state.index = (state.index - 1 + state.items.length) % state.items.length;
        updateStackedCarousel(type);
      };
      next.onclick = () => {
        const state = carouselStates[type];
        if (state.items.length === 0) return;
        state.index = (state.index + 1) % state.items.length;
        updateStackedCarousel(type);
      };
    }
  };
  
  setupNav("stories");
  setupNav("images");
  setupNav("videos");
});
