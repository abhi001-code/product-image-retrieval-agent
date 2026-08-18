import asyncio
import io
from PIL import Image
from agent_engine import (
    calculate_dhash, 
    calculate_ahash, 
    hamming_distance, 
    verify_resolution, 
    verify_no_watermark, 
    verify_no_personal_info, 
    run_product_image_agent
)

def test_unit_constraints():
    print("=== Testing Unit Constraints ===")
    
    # 1. Test Resolution Constraint (>=1000x1000)
    small_img = Image.new('RGB', (800, 600), color='blue')
    valid_img = Image.new('RGB', (1920, 1080), color='blue')
    high_square_img = Image.new('RGB', (1200, 1200), color='green')
    
    res_small = verify_resolution(small_img, 1000)
    assert not res_small["passed"], "Small image should fail >=1000x1000 check"
    
    res_square = verify_resolution(high_square_img, 1000)
    assert res_square["passed"], "1200x1200 image should pass >=1000x1000 check"
    print("Constraint 2 (Resolution Verification): PASSED")
    
    # 2. Test Watermark Constraint
    wm_url = "https://example.com/shutterstock_12345_watermark.jpg"
    wm_res = verify_no_watermark(valid_img, wm_url)
    assert not wm_res["passed"], "Stock watermark URL should be rejected"
    
    clean_url = "https://images.unsplash.com/photo-1505740420928"
    clean_res = verify_no_watermark(valid_img, clean_url)
    assert clean_res["passed"], "Clean studio image should pass watermark check"
    print("Constraint 3 (No Watermark): PASSED")
    
    # 3. Test Personal Info Constraint
    clean_pii = verify_no_personal_info(valid_img, "Sony WH-1000XM5 Studio Shot")
    assert clean_pii["passed"], "Clean product shot should have zero PII"
    
    dirty_pii = verify_no_personal_info(valid_img, "Call John Doe at +1-555-019-2834 for seller info")
    assert not dirty_pii["passed"], "Phone number PII should be flagged"
    print("Constraint 4 (No PII / Faces): PASSED")
    
    # 4. Test Deduplication (dHash & Hamming Distance)
    img1 = Image.new('RGB', (1000, 1000), color='black')
    img2 = Image.new('RGB', (1000, 1000), color='black')
    # make img3 distinct
    img3 = Image.new('RGB', (1000, 1000), color='white')
    
    h1 = calculate_dhash(img1)
    h2 = calculate_dhash(img2)
    h3 = calculate_dhash(img3)
    
    assert hamming_distance(h1, h2) == 0, "Identical images must have 0 Hamming distance"
    print("Constraint 1 (Perceptual Deduplication): PASSED")

async def test_agent_pipeline():
    print("\n=== Testing Full Agent Pipeline ===")
    result = await run_product_image_agent(
        product_name="Sony WH-1000XM5",
        model_number="WH1000XM5/S",
        key_specs="Silver, Noise Canceling Headphones",
        min_resolution=1000
    )
    
    assert result["status"] == "success"
    images = result["images"]
    assert len(images) == 3, f"Expected exactly 3 images, got {len(images)}"
    
    print(f"Product: {result['product_name']} ({result['model_number']})")
    for i, img in enumerate(images, 1):
        print(f"\nImage #{i}:")
        print(f"  Perspective: {img['perspective']}")
        print(f"  Resolution: {img['resolution']} (W={img['width']}, H={img['height']})")
        print(f"  Source URL: {img['source_url']}")
        print(f"  Image URL: {img['url']}")
        print(f"  dHash: {img['dhash']}")
        
        # Verify constraints explicitly on output
        assert img["width"] >= 1000, f"Image {i} width {img['width']} < 1000"
        assert img["height"] >= 1000, f"Image {i} height {img['height']} < 1000"
        assert img["constraints"]["no_duplicates"]["passed"]
        assert img["constraints"]["min_resolution"]["passed"]
        assert img["constraints"]["no_watermark"]["passed"]
        assert img["constraints"]["no_personal_info"]["passed"]
        
    print("\nAll 3 Images meet all 4 constraints perfectly!")

if __name__ == "__main__":
    test_unit_constraints()
    asyncio.run(test_agent_pipeline())
