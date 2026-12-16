// ===== MediaHub - YouTube style static media browser =====

let allMedia = [];
let categories = [];
let currentCategory = "all";
let searchQuery = "";

const VIDEO_EXTS = [".mp4", ".webm", ".mkv", ".mov", ".avi", ".m4v", ".ogv"];
const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"];
const AUDIO_EXTS = [".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac"];

function getExt(filename) {
  const i = filename.lastIndexOf(".");
  return i === -1 ? "" : filename.slice(i).toLowerCase();
}

function getType(filename) {
  const ext = getExt(filename);
  if (VIDEO_EXTS.includes(ext)) return "video";
  if (IMAGE_EXTS.includes(ext)) return "image";
  if (AUDIO_EXTS.includes(ext)) return "audio";
  return "file";
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return dateStr;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function loadData() {
  const grid = document.getElementById("mediaGrid");
  grid.innerHTML = `<div class="loading">Loading media...</div>`;

  try {
    const res = await fetch("media.json?t=" + Date.now());
    if (!res.ok) throw new Error("media.json not found");
    const data = await res.json();

    categories = data.categories || [];
    allMedia = (data.media || []).map((item, idx) => {
      const filename = item.path.split("/").pop();
      return {
        id: item.id || idx,
        title: item.title || filename,
        category: item.category || "Uncategorized",
        path: item.path,
        type: item.type || getType(filename),
        date: item.date || "",
        thumb: item.thumb || null,
      };
    });

    allMedia.sort((a, b) => {
      if (a.date && b.date) return new Date(b.date) - new Date(a.date);
      if (a.date) return -1;
      if (b.date) return 1;
      return 0;
    });

    renderCategories();
    renderMedia();
  } catch (err) {
    console.error(err);
    grid.innerHTML = `
      <div class="empty">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
        <p><strong>media.json</strong> not found or invalid.</p>
        <p style="margin-top:8px;font-size:14px">Use the Upload page to generate it</p>
      </div>`;
  }
}

function renderCategories() {
  const bar = document.getElementById("categoriesBar");
  const side = document.getElementById("sidebarCats");

  bar.innerHTML = `<button class="cat-btn ${currentCategory === "all" ? "active" : ""}" data-category="all">All</button>`;
  side.innerHTML = `<button class="${currentCategory === "all" ? "active" : ""}" data-category="all">All</button>`;

  categories.forEach(cat => {
    const active = currentCategory === cat ? "active" : "";
    bar.innerHTML += `<button class="cat-btn ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
    side.innerHTML += `<button class="${active}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
  });

  document.querySelectorAll("[data-category]").forEach(btn => {
    btn.addEventListener("click", () => {
      currentCategory = btn.dataset.category;
      searchQuery = "";
      document.getElementById("searchInput").value = "";
      renderCategories();
      renderMedia();
      closeSidebar();
    });
  });
}

function renderMedia() {
  const grid = document.getElementById("mediaGrid");
  const titleEl = document.getElementById("sectionTitle");

  let filtered = allMedia;

  if (currentCategory !== "all") {
    filtered = filtered.filter(m => m.category === currentCategory);
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(m =>
      m.title.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q)
    );
  }

  if (searchQuery) {
    titleEl.textContent = `Search: "${searchQuery}"`;
  } else if (currentCategory === "all") {
    titleEl.textContent = "Latest";
  } else {
    titleEl.textContent = currentCategory;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/></svg>
        <p>No media found</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(item => {
    const thumbContent = item.thumb
      ? `<img src="${escapeHtml(item.thumb)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML=getPlaceholder('${item.type}')">`
      : getPlaceholder(item.type);

    return `
      <article class="media-card" data-id="${item.id}">
        <div class="thumb-wrapper">
          ${thumbContent}
        </div>
        <div class="card-info">
          <div class="card-title">${escapeHtml(item.title)}</div>
          <div class="card-meta">${escapeHtml(item.category)}${item.date ? " • " + formatDate(item.date) : ""}</div>
        </div>
      </article>`;
  }).join("");

  grid.querySelectorAll(".media-card").forEach(card => {
    card.addEventListener("click", () => {
      const id = card.dataset.id;
      const item = allMedia.find(m => String(m.id) === String(id));
      if (item) openPlayer(item);
    });
  });
}

function getPlaceholder(type) {
  const icons = {
    video: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>`,
    image: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>`,
    audio: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>`,
    file: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`
  };
  return `<div class="thumb-placeholder">${icons[type] || icons.file}</div>`;
}

window.getPlaceholder = getPlaceholder;

function openPlayer(item) {
  const modal = document.getElementById("playerModal");
  const wrapper = document.getElementById("playerWrapper");
  const title = document.getElementById("playerTitle");
  const meta = document.getElementById("playerMeta");

  title.textContent = item.title;
  meta.textContent = `${item.category}${item.date ? " • " + formatDate(item.date) : ""} • ${item.type}`;

  wrapper.innerHTML = "";

  if (item.type === "video") {
    const video = document.createElement("video");
    video.src = item.path;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    wrapper.appendChild(video);
  } else if (item.type === "image") {
    const img = document.createElement("img");
    img.src = item.path;
    img.alt = item.title;
    wrapper.appendChild(img);
  } else if (item.type === "audio") {
    const audio = document.createElement("audio");
    audio.src = item.path;
    audio.controls = true;
    audio.autoplay = true;
    audio.style.width = "100%";
    audio.style.margin = "40px 0";
    wrapper.appendChild(audio);
  } else {
    wrapper.innerHTML = `
      <div class="download-box">
        <p>This file type cannot be previewed</p>
        <a href="${escapeHtml(item.path)}" download="${escapeHtml(item.title)}">Download file</a>
      </div>`;
  }

  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closePlayer() {
  const modal = document.getElementById("playerModal");
  const wrapper = document.getElementById("playerWrapper");
  modal.classList.remove("open");
  document.body.style.overflow = "";
  wrapper.querySelectorAll("video, audio").forEach(el => {
    el.pause();
    el.src = "";
  });
  wrapper.innerHTML = "";
}

function openSidebar() {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sidebarOverlay").classList.add("open");
}

function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("open");
}

function doSearch() {
  searchQuery = document.getElementById("searchInput").value.trim();
  currentCategory = "all";
  renderCategories();
  renderMedia();
}

document.getElementById("menuBtn").addEventListener("click", openSidebar);
document.getElementById("closeSidebar").addEventListener("click", closeSidebar);
document.getElementById("sidebarOverlay").addEventListener("click", closeSidebar);
document.getElementById("closeModal").addEventListener("click", closePlayer);
document.getElementById("playerModal").addEventListener("click", (e) => {
  if (e.target.id === "playerModal") closePlayer();
});

document.getElementById("searchBtn").addEventListener("click", doSearch);
document.getElementById("searchInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doSearch();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePlayer();
});

loadData();
