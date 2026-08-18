import time
import os
import sys
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

# Ensure UTF-8 output on Windows console
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ARTIFACTS_DIR = r"C:\Users\admin\.gemini\antigravity-ide\brain\7ca7e95f-a57e-46e1-bd40-c7eff8a6140b"

def run_browser_automation():
    print("====================================================")
    print(" STARTING LIVE BROWSER VERIFICATION (Chrome Engine) ")
    print("====================================================")
    
    chrome_options = Options()
    chrome_options.add_argument("--headless=new")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--window-size=1440,1100")
    
    driver = webdriver.Chrome(options=chrome_options)
    wait = WebDriverWait(driver, 35)
    
    try:
        # 1. Navigate to Web App
        print("\n[Step 1] Navigating to http://localhost:8000...")
        driver.get("http://localhost:8000")
        
        # Verify page title
        assert "VisionAgent" in driver.title, f"Unexpected page title: {driver.title}"
        print(f"✓ Page loaded successfully! Title: '{driver.title}'")
        
        # Take initial screenshot
        init_screenshot = os.path.join(ARTIFACTS_DIR, "browser_step1_initial.png")
        driver.save_screenshot(init_screenshot)
        print(f"✓ Saved initial screenshot to: {init_screenshot}")
        
        # 2. Check 4-Constraint Badges
        print("\n[Step 2] Verifying 4-Constraint Badges in Hero Section...")
        badges = driver.find_elements(By.CLASS_NAME, "constraint-chip")
        assert len(badges) == 4, f"Expected 4 constraint chips, found {len(badges)}"
        for i, b in enumerate(badges, 1):
            print(f"   • Constraint #{i}: {b.text.replace(chr(10), ' ')}")
            
        # 3. Click Preset 1: Sony WH-1000XM5
        print("\n[Step 3] Clicking Preset #1 (Sony WH-1000XM5)...")
        preset1_btn = driver.find_element(By.XPATH, "//button[@data-preset='0']")
        preset1_btn.click()
        time.sleep(0.5)
        
        name_val = driver.find_element(By.ID, "product-name").get_attribute("value")
        model_val = driver.find_element(By.ID, "model-number").get_attribute("value")
        specs_val = driver.find_element(By.ID, "key-specs").get_attribute("value")
        
        print(f"✓ Form auto-populated with preset:")
        print(f"   • Product Name: {name_val}")
        print(f"   • Model Number: {model_val}")
        print(f"   • Key Specs:    {specs_val}")
        
        assert "Sony WH-1000XM5" in name_val
        assert "WH1000XM5/S" in model_val
        
        # 4. Trigger Agent Search
        print("\n[Step 4] Clicking 'Execute Agent Retrieval' Button...")
        submit_btn = driver.find_element(By.ID, "btn-run-agent")
        submit_btn.click()
        
        # Verify HUD appears
        hud = wait.until(EC.visibility_of_element_located((By.ID, "agent-hud")))
        print("✓ Live Agent Execution HUD is visible and progressing...")
        
        # Wait for results section to be visible
        print("\n[Step 5] Awaiting Agent Execution Completion & Results...")
        results_sec = wait.until(EC.visibility_of_element_located((By.ID, "results-section")))
        time.sleep(1.0)
        
        # Take Results Screenshot
        results_screenshot = os.path.join(ARTIFACTS_DIR, "browser_step2_results.png")
        driver.save_screenshot(results_screenshot)
        print(f"✓ Saved results screenshot to: {results_screenshot}")
        
        # 5. Inspect the 3 Result Cards
        print("\n[Step 6] Inspecting 3 Curated Product Image Cards...")
        cards = driver.find_elements(By.CLASS_NAME, "product-image-card")
        assert len(cards) == 3, f"Expected exactly 3 product cards, found {len(cards)}"
        
        for idx, card in enumerate(cards, 1):
            perspective = card.find_element(By.CLASS_NAME, "card-perspective-title").text
            res_badge = card.find_element(By.CLASS_NAME, "card-badge-res").text
            source_link = card.find_element(By.CLASS_NAME, "source-url-link").get_attribute("href")
            img_src = card.find_element(By.TAG_NAME, "img").get_attribute("src")
            
            print(f"\n   --- Card #{idx} ---")
            print(f"   • Perspective:  {perspective}")
            print(f"   • Resolution:   {res_badge}")
            print(f"   • Source URL:   {source_link}")
            print(f"   • Direct Image: {img_src[:65]}...")
            
            # Verify constraints checklist inside card
            checks = card.find_elements(By.CLASS_NAME, "check-item")
            assert len(checks) == 4, f"Card #{idx} missing constraint checklist items"
            for c in checks:
                assert "fa-circle-check" in c.find_element(By.TAG_NAME, "i").get_attribute("class")
            print(f"   • Checklist:    All 4 constraints marked PASS (Green Checkmarks)")
            
        # 6. Test Lightbox Inspector
        print("\n[Step 7] Testing Full-Resolution Lightbox Inspector...")
        inspect_btn = cards[0].find_element(By.XPATH, ".//button[contains(., 'Inspect HD')]")
        inspect_btn.click()
        time.sleep(0.6)
        
        modal = driver.find_element(By.ID, "lightbox-modal")
        assert "open" in modal.get_attribute("class"), "Lightbox modal failed to open"
        
        lightbox_img_src = driver.find_element(By.ID, "lightbox-img").get_attribute("src")
        print(f"✓ Lightbox opened in HD: {lightbox_img_src[:70]}...")
        
        # Take Lightbox Screenshot
        lightbox_screenshot = os.path.join(ARTIFACTS_DIR, "browser_step3_lightbox.png")
        driver.save_screenshot(lightbox_screenshot)
        print(f"✓ Saved lightbox screenshot to: {lightbox_screenshot}")
        
        # Close Lightbox
        close_btn = driver.find_element(By.ID, "lightbox-close-btn")
        close_btn.click()
        time.sleep(0.4)
        assert "open" not in modal.get_attribute("class"), "Lightbox modal failed to close"
        print("✓ Lightbox modal closed successfully.")
        
        # 7. Test Diagnostic Tab
        print("\n[Step 8] Testing Single-Image Diagnostic Tab...")
        diag_tab_btn = driver.find_element(By.ID, "tab-btn-inspector")
        diag_tab_btn.click()
        time.sleep(0.4)
        
        diag_tab = driver.find_element(By.ID, "inspector-tab")
        assert "active" in diag_tab.get_attribute("class")
        print("✓ Switched to Single-Image Diagnostic Tab.")
        
        diag_input = driver.find_element(By.ID, "inspect-image-url")
        diag_input.clear()
        test_url = "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=2000&q=95"
        diag_input.send_keys(test_url)
        
        run_diag_btn = driver.find_element(By.ID, "btn-run-inspect")
        run_diag_btn.click()
        
        diag_results = wait.until(EC.visibility_of_element_located((By.ID, "inspector-results")))
        time.sleep(0.8)
        
        diag_report_title = diag_results.find_element(By.TAG_NAME, "h3").text
        badge_status = diag_results.find_element(By.CLASS_NAME, "setting-badge").text
        print(f"✓ Diagnostic inspection completed: '{diag_report_title}' -> {badge_status}")
        
        # Take Diagnostic Screenshot
        diag_screenshot = os.path.join(ARTIFACTS_DIR, "browser_step4_diagnostic.png")
        driver.save_screenshot(diag_screenshot)
        print(f"✓ Saved diagnostic screenshot to: {diag_screenshot}")
        
        print("\n=======================================================")
        print(" ALL BROWSER INTERACTIONS & CHECKS PASSED 100%!       ")
        print("=======================================================")
        
    finally:
        driver.quit()

if __name__ == "__main__":
    run_browser_automation()
