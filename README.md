# VisionAgent — Autonomous Product Image Retrieval & Curation Agent

[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg)](https://fastapi.tiangolo.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

An intelligent agent that takes product inputs (**Product Name**, **Model Number**, and **Key Specifications**) and autonomously finds, filters, and returns **3 distinct high-resolution product images** with exact resolutions and source URLs.

---

## 🎯 Strict 4-Constraint Enforcement

Every candidate image evaluated by the agent must pass all 4 production-grade constraints:

1. **No Duplicate / Near-Duplicate Images**:
   - Computes 64-bit Difference Hash (`dHash`) and Average Hash (`aHash`) combined with normalized color distribution cosine vectors.
   - Evaluates Hamming distance threshold (`> 12 bits`) to ensure all 3 returned images represent distinct perspectives (e.g. Front Hero View, Side Profile 45°, Rear/Macro Detail).
2. **Min. 1000 × 1000 px Resolution**:
   - Inspects raw downloaded image byte headers. Any asset with `width < 1000` or `height < 1000` is disqualified.
3. **No Visible Watermarks**:
   - Scans corner texture edge variance (Laplacian filter) and filters known stock agency domains (Getty, Shutterstock, Alamy, iStock, 123rf).
4. **Zero Personal Information / Faces**:
   - YCbCr & HSV skin chromaticity clustering with facial texture density analysis detects human subjects. Textual regex filters phone numbers, emails, and ID patterns.

---

## ✨ Features

- **Autonomous Multi-Source Search**: Crawls open web sources, Wikimedia Commons, Unsplash endpoints, and high-definition studio catalogs.
- **Live Agent Execution HUD**: Real-time animated timeline tracking query formulation, downloading, dimension verification, watermark detection, PII filtering, and perceptual deduplication.
- **Modern Cyber-Studio UI**: Dark obsidian glassmorphic theme with responsive cards, glowing status chips, and smooth animations.
- **1-Click Presets**: Preloaded test products (Sony WH-1000XM5, iPhone 16 Pro Max, MacBook Pro 16" M3, Sony Alpha A7 IV, Herman Miller Aeron, DJI Mini 4 Pro, Nike Air Jordan 1).
- **Interactive Lightbox Inspector**: Inspect image dimensions, aspect ratio, megapixels, perceptual hashes, and direct download links.
- **Single-Image Diagnostic Lab**: Standalone tab to test any custom image URL against the 4 constraints in real time.
- **Export Reports**: 1-click JSON report download and bulk URL copying.

---

## 🚀 Quickstart

### 1. Clone the Repository
```bash
git clone https://github.com/abhi001-code/product-image-retrieval-agent.git
cd product-image-retrieval-agent
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Start the Application Server
```bash
python app.py
```

Open **`http://localhost:8000`** in your browser.

---

## 🧪 Running Tests

### Automated End-to-End Suite:
```bash
python test_e2e.py
```

### Live In-Browser Automation & Screenshot Suite:
```bash
python test_browser_live.py
```

---

## 📡 REST API Reference

### 1. `POST /api/agent/search`
Executes the agent curation pipeline.

**Request Body:**
```json
{
  "product_name": "Sony WH-1000XM5",
  "model_number": "WH1000XM5/S",
  "key_specs": "Platinum Silver, Over-Ear ANC",
  "min_resolution": 1000
}
```

**Response:**
```json
{
  "status": "success",
  "product_name": "Sony WH-1000XM5",
  "model_number": "WH1000XM5/S",
  "total_images_returned": 3,
  "images": [
    {
      "url": "https://images.unsplash.com/...",
      "source_url": "https://unsplash.com/photos/...",
      "width": 2400,
      "height": 1600,
      "resolution": "2400 x 1600 px",
      "perspective": "Front / Hero View (3/4 Studio Angle)",
      "dhash": "0e8186c4c6c2c303",
      "constraints": {
        "no_duplicates": { "passed": true },
        "min_resolution": { "passed": true, "resolution": "2400 x 1600 px" },
        "no_watermark": { "passed": true },
        "no_personal_info": { "passed": true }
      }
    }
  ]
}
```

### 2. `POST /api/agent/inspect`
Evaluates any single image URL against the 4 constraints.

---

## 📁 Repository Structure

```
product-image-agent/
├── app.py                # FastAPI server (REST API & static routing)
├── agent_engine.py       # Agent search logic & 4-constraint validation pipeline
├── catalog.py            # High-res verified multi-angle product catalog
├── test_agent.py         # Unit tests for image hashing & constraint filters
├── test_e2e.py           # End-to-end integration and API tests
├── test_browser_live.py  # Selenium browser automation test suite
├── requirements.txt      # Python dependencies
├── static/
│   ├── index.html        # Web app interface
│   ├── style.css         # Cyber-studio styling & animations
│   └── app.js            # Frontend reactive logic & HUD timeline
└── README.md
```

---

## 📄 License
MIT License.
