import re
from typing import Literal
from fastapi import APIRouter
from pydantic import BaseModel, Field
from app.services.gemini_service import generate_text

router = APIRouter()


class SimplifyRequest(BaseModel):
    text: str = Field(min_length=1, max_length=12000)
    output_mode: Literal["plain", "summary", "steps", "dyslexia"] = "plain"
    reading_level: Literal["simple", "standard", "detailed"] = "simple"


class SimplifyResponse(BaseModel):
    original: str
    simplified: str
    sentences: list[str]
    mode: str
    output_mode: str
    reading_level: str


REPLACEMENTS = {
    "approximately": "about", "additional": "extra", "assistance": "help",
    "commence": "start", "demonstrate": "show", "determine": "find out",
    " obtain ": " get ", " require ": " need ", " terminate ": " end ",
    " utilize ": " use ", " prior to ": " before ", " in the event that ": " if ",
    " subsequent to ": " after ", " sufficient ": " enough ",
}


def local_simplify(text: str, output_mode: str, reading_level: str) -> str:
    result = " " + re.sub(r"\s+", " ", text).strip() + " "
    for old, new in REPLACEMENTS.items():
        result = re.sub(re.escape(old), new, result, flags=re.IGNORECASE)
    result = re.sub(r";\s*", ". ", result)
    cleaned = re.sub(r"\s+", " ", result).strip()
    parts = [s.strip() for s in re.split(r"(?<=[.!?])\s+", cleaned) if s.strip()]
    if output_mode == "summary":
        limit = 2 if reading_level == "simple" else 4
        return " ".join(parts[:limit])
    if output_mode == "steps":
        return "\n".join(f"{i + 1}. {s}" for i, s in enumerate(parts))
    return cleaned


@router.post("/", response_model=SimplifyResponse)
async def simplify(payload: SimplifyRequest):
    level_guide = {
        "simple": "Use very short sentences (under 12 words) and everyday words suitable for an easy reading level.",
        "standard": "Use clear, plain language suitable for a general adult reader.",
        "detailed": "Keep full technical accuracy and supporting details while removing unnecessary jargon.",
    }[payload.reading_level]

    mode_guide = {
        "plain": "Rewrite the full text in plain language, preserving all facts, names, dates, numbers, and warnings.",
        "summary": "Write a short, clear summary covering only the key points and actions.",
        "steps": "Break the text into clear, numbered action steps (1., 2., 3., ...), one idea per step.",
        "dyslexia": "Format with short, single-idea sentences and clear line breaks between thoughts for easier visual tracking.",
    }[payload.output_mode]

    prompt = (
        f"{mode_guide} {level_guide} Return only the rewritten result:\n\n{payload.text}"
    )

    result, mode = await generate_text(prompt)
    if not result:
        result, mode = local_simplify(payload.text, payload.output_mode, payload.reading_level), "offline"
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", result) if s.strip()]
    return SimplifyResponse(
        original=payload.text,
        simplified=result,
        sentences=sentences,
        mode=mode,
        output_mode=payload.output_mode,
        reading_level=payload.reading_level,
    )
