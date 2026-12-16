// ===== Upload helper page =====

const VIDEO_EXTS = [".mp4", ".webm", ".mkv", ".mov", ".avi", ".m4v", ".ogv"];
const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"];
const AUDIO_EXTS = [".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac"];

let selectedFiles = [];
let existingData = { categories: [], media: [] };

function getExt(name) {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
}

function getType(name) {
  const ext = getExt(name);
  if (VIDEO_EXTS.includes(ext)) return "video";
  if (IMAGE_EXTS.includes(ext)) return "image";
  if (AUDIO_EXTS.includes(ext)) return "audio";
  return "file";
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function today() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function cleanFilename(name) {
  // Remove extension for default title
  const i = name.lastIndexOf(".");
  return i === -1 ? name : name.slice(0, i);
}

// Load existing media.json so we can merge
async function loadExisting() {
  try {
    const res = await fetch("media.json?t=" + Date.now());
    if (res.ok) {
      existingData = await res.json();
      if (!existingData.categories) existingData.categories = [];
      if (!existingData.media) existingData.media = [];
    }
  } catch (e) {
    console.log("No existing media.json yet");
  }

  // Fill category select
  const select = document.getElementById("categorySelect");
  existingData.categories.forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
}

// File selection
const fileInput = document.getElementById("fileInput");
const fileDrop = document.getElementById("fileDrop");
const fileList = document.getElementById("fileList");

fileInput.addEventListener("change", () => {
  addFiles(Array.from(fileInput.files));
  fileInput.value = ""; // allow re-selecting same files
});

// Drag & drop
fileDrop.addEventListener("dragover", (e) => {
  e.preventDefault();
  fileDrop.classList.add("dragover");
});
fileDrop.addEventListener("dragleave", () => {
  fileDrop.classList.remove("dragover");
});
fileDrop.addEventListener("drop", (e) => {
  e.preventDefault();
  fileDrop.classList.remove("dragover");
  addFiles(Array.from(e.dataTransfer.files));
});

function addFiles(files) {
  files.forEach(f => {
    // Avoid exact duplicates by name + size
    if (!selectedFiles.some(sf => sf.name === f.name && sf.size === f.size)) {
      selectedFiles.push(f);
    }
  });
  renderFileList();
  renderDetails();
}

function removeFile(index) {
  selectedFiles.splice(index, 1);
  renderFileList();
  renderDetails();
}

function renderFileList() {
  if (selectedFiles.length === 0) {
    fileList.innerHTML = "";
    document.getElementById("detailsSection").style.display = "none";
    document.getElementById("generateArea").style.display = "none";
    document.getElementById("resultSection").style.display = "none";
    return;
  }

  fileList.innerHTML = selectedFiles.map((f, i) => `
    <div class="file-item">
      <span class="name">${escapeHtml(f.name)}</span>
      <span class="size">${formatSize(f.size)}</span>
      <button class="remove" onclick="removeFile(${i})">&times;</button>
    </div>
  `).join("");
}

function renderDetails() {
  const section = document.getElementById("detailsSection");
  const list = document.getElementById("detailsList");
  const genArea = document.getElementById("generateArea");

  if (selectedFiles.length === 0) {
    section.style.display = "none";
    genArea.style.display = "none";
    return;
  }

  section.style.display = "block";
  genArea.style.display = "block";

  list.innerHTML = selectedFiles.map((f, i) => {
    const defaultTitle = cleanFilename(f.name);
    return `
      <div class="detail-item" data-index="${i}">
        <div class="filename">${escapeHtml(f.name)}</div>
        <div class="detail-row">
          <label>Title</label>
          <input type="text" class="title-input" value="${escapeHtml(defaultTitle)}" />
        </div>
        <div class="detail-row">
          <label>Date (YYYY-MM-DD)</label>
          <input type="date" class="date-input" value="${today()}" />
        </div>
      </div>
    `;
  }).join("");
}

function getCategory() {
  const typed = document.getElementById("categoryInput").value.trim();
  if (typed) return typed;
  return document.getElementById("categorySelect").value.trim();
}

function generate() {
  const category = getCategory();
  if (!category) {
    alert("Please choose or type a category name");
    return;
  }

  if (selectedFiles.length === 0) {
    alert("Please select at least one file");
    return;
  }

  const detailItems = document.querySelectorAll(".detail-item");
  const newEntries = [];

  detailItems.forEach((item, i) => {
    const title = item.querySelector(".title-input").value.trim() || cleanFilename(selectedFiles[i].name);
    const date = item.querySelector(".date-input").value || today();
    const filename = selectedFiles[i].name;
    const type = getType(filename);

    // Sanitize filename for path (basic)
    const safeName = filename; // keep original for now

    newEntries.push({
      title: title,
      category: category,
      path: `media/${category}/${safeName}`,
      type: type,
      date: date
    });
  });

  // Merge with existing
  const allCategories = [...new Set([...existingData.categories, category])];
  const allMedia = [...newEntries, ...existingData.media];

  // Sort newest first
  allMedia.sort((a, b) => {
    if (a.date && b.date) return new Date(b.date) - new Date(a.date);
    return 0;
  });

  const finalJson = {
    categories: allCategories,
    media: allMedia
  };

  const jsonStr = JSON.stringify(finalJson, null, 2);

  // Show result
  document.getElementById("folderPath").textContent = `media/${category}/`;
  document.getElementById("jsonOutput").textContent = jsonStr;
  document.getElementById("resultSection").style.display = "block";

  // Scroll to result
  document.getElementById("resultSection").scrollIntoView({ behavior: "smooth" });

  // Store for copy/download
  window._generatedJson = jsonStr;
  window._generatedObj = finalJson;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Buttons
document.getElementById("generateBtn").addEventListener("click", generate);

document.getElementById("copyBtn").addEventListener("click", () => {
  if (!window._generatedJson) return;
  navigator.clipboard.writeText(window._generatedJson).then(() => {
    const btn = document.getElementById("copyBtn");
    btn.textContent = "Copied!";
    setTimeout(() => btn.textContent = "Copy JSON", 2000);
  });
});

document.getElementById("downloadBtn").addEventListener("click", () => {
  if (!window._generatedJson) return;
  const blob = new Blob([window._generatedJson], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "media.json";
  a.click();
  URL.revokeObjectURL(url);
});

// Init
loadExisting();
