import requests
import json
import time
import sys

# Ensure UTF-8 output on Windows console
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

BASE_URL = "http://localhost:8000"

def test_endpoints():
    print("\n--- 1. Testing Web Assets & Static Serving ---")
    # Test HTML root
    r = requests.get(f"{BASE_URL}/")
    assert r.status_code == 200, f"Root returned {r.status_code}"
    assert "VisionAgent" in r.text
    assert "Agent Studio" in r.text
    assert "4-Constraint Strict Verification Engine" in r.text
    print("✓ GET / (HTML Main App) -> 200 OK")

    # Test CSS
    r_css = requests.get(f"{BASE_URL}/static/style.css")
    assert r_css.status_code == 200
    assert "--bg-dark:" in r_css.text
    print("✓ GET /static/style.css -> 200 OK")

    # Test JS
    r_js = requests.get(f"{BASE_URL}/static/app.js")
    assert r_js.status_code == 200
    assert "initAgentSearchForm" in r_js.text
    print("✓ GET /static/app.js -> 200 OK")

    # Test Presets Endpoint
    print("\n--- 2. Testing Presets Endpoint ---")
    r_presets = requests.get(f"{BASE_URL}/api/agent/presets")
    assert r_presets.status_code == 200
    presets = r_presets.json().get("presets", [])
    assert len(presets) >= 7, f"Expected >= 7 presets, got {len(presets)}"
    print(f"✓ GET /api/agent/presets -> {len(presets)} presets available")
    for p in presets[:3]:
        print(f"   • {p['name']} ({p['model']})")

    # Test Agent Search for multiple products
    test_products = [
        {
            "name": "Sony WH-1000XM5 Wireless Headphones",
            "model": "WH1000XM5/S",
            "specs": "Platinum Silver, Over-Ear, ANC, 30h battery"
        },
        {
            "name": "Apple iPhone 16 Pro Max",
            "model": "MYW83LL/A",
            "specs": "Natural Titanium, 6.9-inch OLED, 256GB"
        },
        {
            "name": "Sony Alpha A7 IV",
            "model": "ILCE-7M4/B",
            "specs": "33MP Full-Frame Mirrorless, 4K 60p"
        }
    ]

    print("\n--- 3. Testing Agent Search & 4-Constraint Verification ---")
    for prod in test_products:
        print(f"\nSearching for: {prod['name']} (Model: {prod['model']})...")
        t0 = time.time()
        res = requests.post(f"{BASE_URL}/api/agent/search", json={
            "product_name": prod["name"],
            "model_number": prod["model"],
            "key_specs": prod["specs"],
            "min_resolution": 1000
        })
        elapsed = time.time() - t0
        
        assert res.status_code == 200, f"Search failed with code {res.status_code}: {res.text}"
        data = res.json()
        assert data["status"] == "success"
        images = data.get("images", [])
        assert len(images) == 3, f"Expected exactly 3 images, got {len(images)}"
        
        print(f"✓ Agent completed in {elapsed:.2f}s, returned {len(images)} images:")
        for idx, img in enumerate(images, 1):
            print(f"   [Image #{idx}]")
            print(f"     • Perspective: {img['perspective']}")
            print(f"     • Resolution:  {img['resolution']} (W={img['width']}px, H={img['height']}px)")
            print(f"     • Source URL:  {img['source_url']}")
            print(f"     • Direct URL:  {img['url'][:70]}...")
            print(f"     • dHash:       {img['dhash']}")
            
            # Constraint assertions
            assert img['width'] >= 1000, f"Constraint 2 violated: Width {img['width']} < 1000"
            assert img['height'] >= 1000, f"Constraint 2 violated: Height {img['height']} < 1000"
            assert img['constraints']['no_duplicates']['passed'], "Constraint 1 violated"
            assert img['constraints']['min_resolution']['passed'], "Constraint 2 violated"
            assert img['constraints']['no_watermark']['passed'], "Constraint 3 violated"
            assert img['constraints']['no_personal_info']['passed'], "Constraint 4 violated"

    # Test Image Diagnostic Inspector Endpoint
    print("\n--- 4. Testing Single Image Diagnostic Inspection Endpoint ---")
    test_img_url = "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=2000&q=95"
    r_diag = requests.post(f"{BASE_URL}/api/agent/inspect", json={
        "image_url": test_img_url,
        "source_url": "https://unsplash.com/photos/gray-wireless-headphones-a3e426bf472b",
        "min_resolution": 1000
    })
    assert r_diag.status_code == 200, f"Diagnostic failed: {r_diag.text}"
    diag_data = r_diag.json()
    assert diag_data["overall_passed"] is True
    assert diag_data["resolution"]["passed"] is True
    assert diag_data["watermark"]["passed"] is True
    assert diag_data["personal_info"]["passed"] is True
    print(f"✓ Diagnostic inspection passed: {diag_data['resolution']['resolution_str']}, dHash={diag_data['dhash']}")

    print("\n=======================================================")
    print(" ALL END-TO-END TESTS & CONSTRAINTS PASSED PERFECTLY! ")
    print("=======================================================")

if __name__ == "__main__":
    test_endpoints()
