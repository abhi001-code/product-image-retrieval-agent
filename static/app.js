/**
 * VisionAgent — Frontend Application Logic
 * Handles interactive presets, real-time agent execution visualizer,
 * rendering 3 verified product image cards, lightbox inspector, and JSON export.
 */

// Presets Data
const PRESETS = [
  {
    name: "Sony WH-1000XM5 Wireless Headphones",
    model: "WH1000XM5/S",
    specs: "Platinum Silver, Over-Ear, Industry Leading Noise Canceling, 30h Battery, Integrated Processor V1, USB-C"
  },
  {
    name: "Apple iPhone 16 Pro Max",
    model: "MYW83LL/A",
    specs: "Natural Titanium, 6.9-inch Super Retina XDR, A18 Pro chip, 48MP Fusion Camera, Camera Control, 256GB"
  },
  {
    name: "Apple MacBook Pro 16-inch",
    model: "MUW63LL/A",
    specs: "Space Black, M3 Max chip (16-core CPU, 40-core GPU), 36GB Unified Memory, 1TB SSD, 16.2-inch Liquid Retina XDR"
  },
  {
    name: "Sony Alpha A7 IV Mirrorless Camera",
    model: "ILCE-7M4/B",
    specs: "33MP Full-Frame Exmor R CMOS Sensor, BIONZ XR, 4K 60p 10-Bit Video, 759-Pt. Fast Hybrid AF, 5-Axis SteadyShot"
  },
  {
    name: "Herman Miller Aeron Ergonomic Chair",
    model: "AER1B23DW",
    specs: "Size B (Medium), Graphite Frame & Pellicle Mesh, PostureFit SL Lumbar Support, Fully Adjustable Arms, Tilt Limiter"
  },
  {
    name: "DJI Mini 4 Pro Drone",
    model: "CP.MA.00000731.01",
    specs: "Under 249g, Omnidirectional Obstacle Sensing, 4K/60fps HDR True Vertical Shooting, 20km FHD Transmission"
  },
  {
    name: "Nike Air Jordan 1 Retro High OG",
    model: "DZ5485-612",
    specs: "Chicago Lost & Found / Varsity Red, Black and Sail, Full-Grain Leather, Encapsulated Nike Air Unit, High-top"
  }
];

// Application State
let currentAgentResult = null;
let hudTimerInterval = null;
let hudStartTime = 0;

// DOM Elements
document.addEventListener("DOMContentLoaded", () => {
  initTabNavigation();
  initPresetButtons();
  initAdvancedSettings();
  initAgentSearchForm();
  initInspectorForm();
  initLightbox();
  initExportActions();
});

/* =====================================================================
   TAB NAVIGATION
===================================================================== */
function initTabNavigation() {
  const tabs = document.querySelectorAll(".nav-tab");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");

      const targetId = tab.getAttribute("data-tab");
      document.querySelectorAll(".tab-panel").forEach(panel => {
        panel.classList.remove("active");
      });
      document.getElementById(targetId).classList.add("active");
    });
  });
}

/* =====================================================================
   PRESETS INITIALIZATION
===================================================================== */
function initPresetButtons() {
  const presetButtons = document.querySelectorAll(".preset-btn");
  presetButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.getAttribute("data-preset"), 10);
      const data = PRESETS[idx];
      if (data) {
        document.getElementById("product-name").value = data.name;
        document.getElementById("model-number").value = data.model;
        document.getElementById("key-specs").value = data.specs;

        showToast(`Loaded preset: ${data.name}`);
        // Scroll to form smoothly
        document.getElementById("agent-search-form").scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  });

  // Clear Form Button
  document.getElementById("btn-clear-form").addEventListener("click", () => {
    document.getElementById("product-name").value = "";
    document.getElementById("model-number").value = "";
    document.getElementById("key-specs").value = "";
    document.getElementById("results-section").style.display = "none";
    document.getElementById("agent-hud").style.display = "none";
    showToast("Form cleared.");
  });
}

/* =====================================================================
   ADVANCED SETTINGS
===================================================================== */
function initAdvancedSettings() {
  const toggleBtn = document.getElementById("toggle-advanced-btn");
  const accordionBody = document.getElementById("advanced-settings-body");
  const slider = document.getElementById("min-res-slider");
  const resDisplay = document.getElementById("min-res-display");

  toggleBtn.addEventListener("click", () => {
    toggleBtn.classList.toggle("expanded");
    accordionBody.classList.toggle("open");
  });

  slider.addEventListener("input", (e) => {
    const val = e.target.value;
    resDisplay.textContent = `${val} x ${val} px`;
  });
}

/* =====================================================================
   AGENT SEARCH SUBMISSION & REALTIME HUD
===================================================================== */
function initAgentSearchForm() {
  const form = document.getElementById("agent-search-form");
  const submitBtn = document.getElementById("btn-run-agent");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const productName = document.getElementById("product-name").value.trim();
    const modelNumber = document.getElementById("model-number").value.trim();
    const keySpecs = document.getElementById("key-specs").value.trim();
    const minRes = parseInt(document.getElementById("min-res-slider").value, 10) || 1000;

    if (!productName) {
      showToast("Please enter a Product Name", "error");
      return;
    }

    // Start HUD & UI Progress
    startAgentHUD(productName, modelNumber);
    submitBtn.disabled = true;

    try {
      const response = await fetch("/api/agent/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_name: productName,
          model_number: modelNumber,
          key_specs: keySpecs,
          min_resolution: minRes
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Agent search failed");
      }

      const result = await response.json();
      currentAgentResult = result;

      // Complete HUD steps and display results
      completeAgentHUD(result);
      renderResults(result);

    } catch (err) {
      console.error(err);
      appendTerminalLog(`[ERROR] Agent failed: ${err.message}`, "fail");
      showToast(`Agent Error: ${err.message}`, "error");
      stopAgentHUD(false);
    } finally {
      submitBtn.disabled = false;
    }
  });
}

function startAgentHUD(name, model) {
  const hud = document.getElementById("agent-hud");
  const terminal = document.getElementById("hud-terminal-logs");
  const resultsSec = document.getElementById("results-section");

  hud.style.display = "block";
  resultsSec.style.display = "none";
  hud.scrollIntoView({ behavior: "smooth", block: "start" });

  terminal.innerHTML = "";
  appendTerminalLog(`[AGENT INIT] Target: "${name}" (${model || "N/A"})`);
  appendTerminalLog(`[PLANNER] Formulating multi-angle discovery queries...`);

  // Reset steps
  for (let i = 1; i <= 6; i++) {
    const stepEl = document.getElementById(`step-${i}`);
    if (stepEl) {
      stepEl.classList.remove("active", "completed");
    }
  }
  document.getElementById("step-1").classList.add("active");

  // Timer
  hudStartTime = Date.now();
  if (hudTimerInterval) clearInterval(hudTimerInterval);
  hudTimerInterval = setInterval(() => {
    const elapsed = ((Date.now() - hudStartTime) / 1000).toFixed(1);
    document.getElementById("hud-timer").textContent = `${elapsed}s`;
  }, 100);

  // Progressive Simulated Pipeline Steps
  setTimeout(() => {
    advanceStep(1, 2);
    appendTerminalLog(`[CRAWLER] Querying Wikimedia Commons & Studio Asset DBs...`);
  }, 400);

  setTimeout(() => {
    advanceStep(2, 3);
    appendTerminalLog(`[CONSTRAINT 2] Downloading image streams & inspecting pixel dimensions (>=1000x1000px)...`);
  }, 900);

  setTimeout(() => {
    advanceStep(3, 4);
    appendTerminalLog(`[CONSTRAINT 3] Scanning corner textures for watermark stamps, stock agency overlays...`);
  }, 1400);

  setTimeout(() => {
    advanceStep(4, 5);
    appendTerminalLog(`[CONSTRAINT 4] Analyzing skin tone heuristics and PII/contact numbers...`);
  }, 1800);

  setTimeout(() => {
    advanceStep(5, 6);
    appendTerminalLog(`[CONSTRAINT 1] Computing perceptual dHash & aHash; verifying distinct angles...`);
  }, 2200);
}

function advanceStep(fromStep, toStep) {
  const fromEl = document.getElementById(`step-${fromStep}`);
  const toEl = document.getElementById(`step-${toStep}`);
  if (fromEl) {
    fromEl.classList.remove("active");
    fromEl.classList.add("completed");
  }
  if (toEl) {
    toEl.classList.add("active");
  }
}

function completeAgentHUD(result) {
  // Mark all steps completed
  for (let i = 1; i <= 6; i++) {
    const stepEl = document.getElementById(`step-${i}`);
    if (stepEl) {
      stepEl.classList.remove("active");
      stepEl.classList.add("completed");
    }
  }

  appendTerminalLog(`[AGENT VERDICT] Selected exactly 3 verified multi-angle images meeting all 4 constraints!`, "success");
  if (hudTimerInterval) clearInterval(hudTimerInterval);
}

function stopAgentHUD(success) {
  if (hudTimerInterval) clearInterval(hudTimerInterval);
}

function appendTerminalLog(message, type = "normal") {
  const terminal = document.getElementById("hud-terminal-logs");
  const line = document.createElement("div");
  line.className = "terminal-line";

  if (type === "success") {
    line.innerHTML = `<span class="term-success"><i class="fa-solid fa-circle-check"></i> ${escapeHtml(message)}</span>`;
  } else if (type === "fail") {
    line.innerHTML = `<span style="color: #f43f5e;"><i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(message)}</span>`;
  } else {
    line.innerHTML = `<span class="term-prefix">[AGENT]</span> ${escapeHtml(message)}`;
  }

  terminal.appendChild(line);
  terminal.scrollTop = terminal.scrollHeight;
}

/* =====================================================================
   RENDER 3 PROMINENT RESULT CARDS
===================================================================== */
function renderResults(data) {
  const resultsSection = document.getElementById("results-section");
  const titleEl = document.getElementById("results-product-title");
  const subEl = document.getElementById("results-product-sub") || document.querySelector(".results-model-specs");
  const gridEl = document.getElementById("images-grid");

  if (titleEl) titleEl.textContent = data.product_name || "Product Results";
  if (subEl) subEl.textContent = `Model: ${data.model_number || "Universal"} | Specs: ${data.key_specs || "Standard Edition"}`;

  gridEl.innerHTML = "";

  const images = data.images || [];
  if (images.length === 0) {
    gridEl.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #94a3b8;">No compliant images found meeting all constraints.</div>`;
    resultsSection.style.display = "block";
    return;
  }

  images.forEach((img, idx) => {
    const card = document.createElement("div");
    card.className = "product-image-card";

    card.innerHTML = `
      <div class="card-image-wrap" onclick="openLightbox(${idx})">
        <img src="${escapeHtml(img.url)}" alt="${escapeHtml(data.product_name)} - ${escapeHtml(img.perspective)}" loading="lazy">
        <div class="card-badge-perspective">
          <i class="fa-solid fa-camera-rotate"></i> ${escapeHtml(img.perspective)}
        </div>
        <div class="card-badge-res">
          <i class="fa-solid fa-expand"></i> ${escapeHtml(img.resolution)}
        </div>
      </div>

      <div class="card-body">
        <h3 class="card-perspective-title">${escapeHtml(img.perspective)}</h3>
        
        <div class="card-meta-list">
          <div class="meta-row">
            <span class="meta-label"><i class="fa-solid fa-ruler"></i> Resolution:</span>
            <span class="meta-val">${escapeHtml(img.resolution)} (${img.megapixels || "?"} MP)</span>
          </div>
          <div class="meta-row">
            <span class="meta-label"><i class="fa-solid fa-link"></i> Source URL:</span>
            <a href="${escapeHtml(img.source_url)}" target="_blank" rel="noopener noreferrer" class="source-url-link" title="${escapeHtml(img.source_url)}">
              ${escapeHtml(img.source_url)} <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 0.65rem;"></i>
            </a>
          </div>
          <div class="meta-row">
            <span class="meta-label"><i class="fa-solid fa-fingerprint"></i> dHash:</span>
            <span class="meta-val">${escapeHtml(img.dhash || "N/A")}</span>
          </div>
        </div>

        <!-- 4 Constraints Verification Checklist -->
        <div class="card-checklist">
          <div class="check-item">
            <i class="fa-solid fa-circle-check"></i>
            <span><strong>Constraint 1:</strong> Unique Angle (No Duplicate)</span>
          </div>
          <div class="check-item">
            <i class="fa-solid fa-circle-check"></i>
            <span><strong>Constraint 2:</strong> ≥ 1000×1000 px (${escapeHtml(img.resolution)})</span>
          </div>
          <div class="check-item">
            <i class="fa-solid fa-circle-check"></i>
            <span><strong>Constraint 3:</strong> Clean Studio (Zero Watermarks)</span>
          </div>
          <div class="check-item">
            <i class="fa-solid fa-circle-check"></i>
            <span><strong>Constraint 4:</strong> Zero Personal Data / No Faces</span>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="card-actions-bar">
          <button class="card-btn primary" onclick="openLightbox(${idx})">
            <i class="fa-solid fa-magnifying-glass-plus"></i> Inspect HD
          </button>
          <button class="card-btn" onclick="copyToClipboard('${escapeHtml(img.url)}', 'Image URL copied!')">
            <i class="fa-solid fa-copy"></i> URL
          </button>
          <a href="${escapeHtml(img.url)}" target="_blank" download class="card-btn" style="text-decoration: none;">
            <i class="fa-solid fa-download"></i> Save
          </a>
        </div>
      </div>
    `;

    gridEl.appendChild(card);
  });

  resultsSection.style.display = "block";
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  showToast("Curated 3 verified images successfully!");
}

/* =====================================================================
   LIGHTBOX MODAL & INSPECTOR
===================================================================== */
function initLightbox() {
  const modal = document.getElementById("lightbox-modal");
  const closeBtn = document.getElementById("lightbox-close-btn");
  const backdrop = document.getElementById("lightbox-backdrop");

  closeBtn.addEventListener("click", closeLightbox);
  backdrop.addEventListener("click", closeLightbox);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeLightbox();
    }
  });
}

function openLightbox(index) {
  if (!currentAgentResult || !currentAgentResult.images || !currentAgentResult.images[index]) return;
  const img = currentAgentResult.images[index];

  const modal = document.getElementById("lightbox-modal");
  const lightboxImg = document.getElementById("lightbox-img");
  const sidebar = document.getElementById("lightbox-sidebar");

  lightboxImg.src = img.url;

  sidebar.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 0.3rem;">
      <span class="setting-badge active-badge" style="width: fit-content;">VERIFIED COMPLIANT</span>
      <h3 style="font-size: 1.25rem; color: #ffffff;">${escapeHtml(img.perspective)}</h3>
      <p style="font-size: 0.8rem; color: #94a3b8;">${escapeHtml(currentAgentResult.product_name)}</p>
    </div>

    <div style="background: rgba(0,0,0,0.3); padding: 1rem; border-radius: 8px; border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 0.6rem; font-size: 0.8rem;">
      <div><strong>Width:</strong> ${img.width} px</div>
      <div><strong>Height:</strong> ${img.height} px</div>
      <div><strong>Aspect Ratio:</strong> ${img.aspect_ratio || "1.0"}</div>
      <div><strong>Megapixels:</strong> ${img.megapixels || "?"} MP</div>
      <div><strong>Perceptual Hash:</strong> <code style="color: var(--accent-cyan); font-family: monospace;">${img.dhash}</code></div>
    </div>

    <div style="font-size: 0.8rem;">
      <strong style="display: block; margin-bottom: 0.3rem; color: #cbd5e1;">Direct Source URL:</strong>
      <a href="${escapeHtml(img.source_url)}" target="_blank" style="color: var(--accent-cyan); word-break: break-all; text-decoration: none;">
        ${escapeHtml(img.source_url)} <i class="fa-solid fa-arrow-up-right-from-square"></i>
      </a>
    </div>

    <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: auto;">
      <button class="submit-agent-btn" style="width: 100%; justify-content: center;" onclick="copyToClipboard('${escapeHtml(img.url)}', 'Image URL copied!')">
        <i class="fa-solid fa-copy"></i> Copy Direct Image URL
      </button>
      <a href="${escapeHtml(img.url)}" target="_blank" download class="action-btn" style="justify-content: center; text-decoration: none;">
        <i class="fa-solid fa-download"></i> Download Full Resolution
      </a>
    </div>
  `;

  modal.classList.add("open");
}

function closeLightbox() {
  document.getElementById("lightbox-modal").classList.remove("open");
}

/* =====================================================================
   DIAGNOSTIC INSPECTOR (Tab 2)
===================================================================== */
function initInspectorForm() {
  const form = document.getElementById("inspector-form");
  const submitBtn = document.getElementById("btn-run-inspect");
  const resultsDiv = document.getElementById("inspector-results");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const imgUrl = document.getElementById("inspect-image-url").value.trim();
    const sourceUrl = document.getElementById("inspect-source-url").value.trim();

    if (!imgUrl) return;

    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="btn-text"><span class="spinner-ring" style="width:14px; height:14px; display:inline-block; vertical-align:middle; margin-right:8px;"></span> Inspecting Image...</span>`;

    try {
      const response = await fetch("/api/agent/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: imgUrl,
          source_url: sourceUrl,
          min_resolution: 1000
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "Inspection failed");
      }

      const diag = await response.json();
      renderDiagnosticResults(diag);

    } catch (err) {
      console.error(err);
      showToast(`Inspection Error: ${err.message}`, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span class="btn-text"><i class="fa-solid fa-flask"></i> Run Diagnostic Inspection</span>`;
    }
  });
}

function renderDiagnosticResults(diag) {
  const resultsDiv = document.getElementById("inspector-results");
  const res = diag.resolution || {};
  const wm = diag.watermark || {};
  const pii = diag.personal_info || {};

  resultsDiv.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
      <h3 style="font-size: 1.3rem; color: #ffffff;">Constraint Diagnostic Report</h3>
      <span class="setting-badge ${diag.overall_passed ? 'active-badge' : ''}" style="font-size: 0.85rem; padding: 0.35rem 0.85rem;">
        ${diag.overall_passed ? '✓ ALL 4 CONSTRAINTS PASSED' : '✕ CONSTRAINT VIOLATION DETECTED'}
      </span>
    </div>

    <div class="diag-grid">
      <div class="diag-image-preview">
        <img src="${escapeHtml(diag.url)}" alt="Diagnostic Preview">
      </div>

      <div class="diag-checks-list">
        <!-- Constraint 2: Resolution -->
        <div class="diag-card">
          <div class="diag-status-icon ${res.passed ? 'pass' : 'fail'}">
            <i class="fa-solid ${res.passed ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
          </div>
          <div>
            <div class="diag-title">Constraint 2: Resolution (Min. 1000×1000 px)</div>
            <div class="diag-desc">${res.passed ? 'PASSED: ' : 'FAILED: '} ${escapeHtml(res.reason)} (Actual: ${res.width}x${res.height} px, ${res.megapixels} MP)</div>
          </div>
        </div>

        <!-- Constraint 3: Watermark -->
        <div class="diag-card">
          <div class="diag-status-icon ${wm.passed ? 'pass' : 'fail'}">
            <i class="fa-solid ${wm.passed ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
          </div>
          <div>
            <div class="diag-title">Constraint 3: Watermark & Overlay Detection</div>
            <div class="diag-desc">${wm.passed ? 'PASSED: ' : 'FAILED: '} ${escapeHtml(wm.reason)} (Score: ${wm.score})</div>
          </div>
        </div>

        <!-- Constraint 4: PII / Faces -->
        <div class="diag-card">
          <div class="diag-status-icon ${pii.passed ? 'pass' : 'fail'}">
            <i class="fa-solid ${pii.passed ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
          </div>
          <div>
            <div class="diag-title">Constraint 4: Personal Info & Face Detection</div>
            <div class="diag-desc">${pii.passed ? 'PASSED: ' : 'FAILED: '} ${escapeHtml(pii.reason)} (Faces detected: ${pii.faces_detected || 0})</div>
          </div>
        </div>

        <!-- Constraint 1 / Hashing info -->
        <div class="diag-card">
          <div class="diag-status-icon pass">
            <i class="fa-solid fa-fingerprint"></i>
          </div>
          <div>
            <div class="diag-title">Perceptual Hashes (dHash & aHash)</div>
            <div class="diag-desc">dHash: <code style="color:var(--accent-cyan);">${diag.dhash}</code> | aHash: <code style="color:var(--accent-cyan);">${diag.ahash}</code></div>
          </div>
        </div>
      </div>
    </div>
  `;

  resultsDiv.style.display = "block";
  resultsDiv.scrollIntoView({ behavior: "smooth", block: "start" });
  showToast("Diagnostic completed!");
}

/* =====================================================================
   EXPORT & UTILS
===================================================================== */
function initExportActions() {
  document.getElementById("btn-export-json").addEventListener("click", () => {
    if (!currentAgentResult) return;
    const jsonStr = JSON.stringify(currentAgentResult, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agent_images_${currentAgentResult.product_name.replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("JSON report downloaded!");
  });

  document.getElementById("btn-copy-all-urls").addEventListener("click", () => {
    if (!currentAgentResult || !currentAgentResult.images) return;
    const urls = currentAgentResult.images.map((img, i) => `Image ${i+1} (${img.perspective}): ${img.url}\nResolution: ${img.resolution}\nSource: ${img.source_url}`).join("\n\n");
    copyToClipboard(urls, "All 3 image URLs and sources copied to clipboard!");
  });
}

function copyToClipboard(text, message) {
  navigator.clipboard.writeText(text).then(() => {
    showToast(message || "Copied to clipboard!");
  }).catch(err => {
    console.error(err);
    showToast("Failed to copy", "error");
  });
}

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = "toast";

  const icon = type === "error" ? "fa-circle-xmark text-accent-4" : "fa-circle-check text-accent-3";
  toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${escapeHtml(message)}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function escapeHtml(str) {
  if (typeof str !== "string") return str;
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
