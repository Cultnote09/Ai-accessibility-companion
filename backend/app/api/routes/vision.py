from typing import Literal
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from app.services.gemini_service import generate_text

router = APIRouter()
MAX_BYTES = 8 * 1024 * 1024
ALLOWED = {"image/jpeg", "image/png", "image/webp", "image/gif"}


class VisionResponse(BaseModel):
    description: str
    mode: str
    detail_level: str
    filename: str


@router.post("/describe", response_model=VisionResponse)
async def describe_image(
    file: UploadFile = File(...),
    mode: Literal["concise", "detailed", "read_text"] = Form("concise"),
):
    if file.content_type not in ALLOWED:
        raise HTTPException(status_code=415, detail="Please upload a JPG, PNG, WEBP, or GIF image.")
    data = await file.read(MAX_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="The image must be 8 MB or smaller.")
    try:
        from PIL import Image
        import io
        image = Image.open(io.BytesIO(data))
        image.verify()
        dimensions = f"{image.width} by {image.height} pixels"
    except Exception:
        raise HTTPException(status_code=400, detail="The file could not be read as a valid image.")

    uncertainty_rule = (
        "CRITICAL SAFETY RULE: If any text, number, medication dosage, expiration date, or street sign "
        "is blurry, cut off, or hard to read, explicitly state 'I am not sure about...' instead of guessing."
    )

    if mode == "read_text":
        prompt = (
            "Read and transcribe all visible text from this image (signs, menus, labels, documents) in logical reading order. "
            "If text is blurry or partially obscured, mark it as [unclear] rather than guessing. "
            f"{uncertainty_rule}"
        )
    elif mode == "detailed":
        prompt = (
            "Provide a detailed, well-structured description of this image for a blind or low-vision user. "
            "Include layout, foreground/background objects, colors, any legible text, and potential hazards. "
            f"{uncertainty_rule}"
        )
    else:
        prompt = (
            "Describe this image concisely in 1 to 2 clear, plain-language sentences for a blind or low-vision user. "
            "Focus on the most important subject or action first. "
            f"{uncertainty_rule}"
        )

    result, ai_mode = await generate_text(prompt, image_bytes=data, mime_type=file.content_type)
    if not result:
        if mode == "read_text":
            result = (
                f"Offline mode: this is a valid image ({dimensions}), but text extraction requires Gemini Vision. "
                "I cannot read text offline and will not guess."
            )
        else:
            result = (
                f"Offline image information: this appears to be a valid image measuring {dimensions}. "
                "A visual description is unavailable because Gemini is not configured or could not be reached. "
                "No image contents have been inferred."
            )
        ai_mode = "offline"

    return VisionResponse(
        description=result,
        mode=ai_mode,
        detail_level=mode,
        filename=file.filename or "uploaded image",
    )
