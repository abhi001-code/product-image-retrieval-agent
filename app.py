import os
import io
import logging
from typing import Optional
from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from PIL import Image
import httpx

from agent_engine import (
    run_product_image_agent,
    verify_resolution,
    verify_no_watermark,
    verify_no_personal_info,
    calculate_dhash,
    calculate_ahash
)
from catalog import CURATED_CATALOG

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("app")

app = FastAPI(
    title="Product Image Agent API",
    description="Autonomous Agent for Curating Multi-Perspective, High-Resolution, Watermark-Free & PII-Free Product Images",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure static directory exists
os.makedirs("static", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

class ProductSearchRequest(BaseModel):
    product_name: str = Field(..., description="Name of the product (e.g., Sony WH-1000XM5)")
    model_number: Optional[str] = Field("", description="Specific model number (e.g., WH1000XM5/S)")
    key_specs: Optional[str] = Field("", description="Key specifications, color, or features")
    min_resolution: Optional[int] = Field(1000, description="Minimum width & height threshold in pixels")

class ImageInspectRequest(BaseModel):
    image_url: str = Field(..., description="URL of an image to test against constraints")
    source_url: Optional[str] = Field("", description="Source webpage URL")
    min_resolution: Optional[int] = Field(1000, description="Minimum resolution threshold")

@app.get("/")
async def root():
    index_path = os.path.join("static", "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {"message": "Product Image Agent API is running. Frontend static assets loading..."}

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "Product Image Retrieval & Filtering Agent",
        "constraints_enforced": [
            "1. No duplicate / near duplicates (Perceptual dHash/aHash)",
            "2. Min 1000x1000 px resolution",
            "3. No visible watermark (Logo/Grid scanning)",
            "4. Zero personal information / faces / PII"
        ]
    }

@app.get("/api/agent/presets")
async def get_presets():
    """Returns curated preset products for instant 1-click testing."""
    presets = []
    for item in CURATED_CATALOG:
        presets.append({
            "name": item["name"],
            "model": item["model"],
            "specs": item["specs"],
            "category": item["category"],
            "sample_thumb": item["images"][0]["url"]
        })
    return {"presets": presets}

@app.post("/api/agent/search")
async def agent_search(payload: ProductSearchRequest):
    """
    Executes the autonomous agent pipeline to find and return exactly 3
    distinct product images meeting all 4 constraints.
    """
    if not payload.product_name.strip():
        raise HTTPException(status_code=400, detail="Product name is required")
        
    try:
        result = await run_product_image_agent(
            product_name=payload.product_name.strip(),
            model_number=(payload.model_number or "").strip(),
            key_specs=(payload.key_specs or "").strip(),
            min_resolution=payload.min_resolution or 1000
        )
        return result
    except Exception as e:
        logger.error(f"Error during agent search: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/agent/inspect")
async def agent_inspect_image(payload: ImageInspectRequest):
    """
    Live diagnostic endpoint to evaluate any arbitrary image URL against all 4 constraints.
    """
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get(payload.image_url, follow_redirects=True)
            if resp.status_code != 200:
                raise HTTPException(status_code=400, detail=f"Failed to fetch image: HTTP {resp.status_code}")
                
            img = Image.open(io.BytesIO(resp.content))
            
            res_val = verify_resolution(img, payload.min_resolution or 1000)
            wm_val = verify_no_watermark(img, payload.image_url)
            pii_val = verify_no_personal_info(img, payload.source_url or payload.image_url)
            dhash_val = calculate_dhash(img)
            ahash_val = calculate_ahash(img)
            
            all_passed = res_val["passed"] and wm_val["passed"] and pii_val["passed"]
            
            return {
                "url": payload.image_url,
                "overall_passed": all_passed,
                "resolution": res_val,
                "watermark": wm_val,
                "personal_info": pii_val,
                "dhash": dhash_val,
                "ahash": ahash_val,
                "format": img.format,
                "mode": img.mode,
                "megapixels": res_val["megapixels"]
            }
    except Exception as e:
        logger.error(f"Inspection error: {e}")
        raise HTTPException(status_code=400, detail=f"Inspection failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
