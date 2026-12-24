import os
import asyncio
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
_client = None
_client_checked = False

def get_client():
    """Create the official Gemini client lazily; absence of a key is not an error."""
    global _client, _client_checked
    if _client_checked:
        return _client
    _client_checked = True
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        return None
    try:
        from google import genai
        _client = genai.Client(api_key=key)
    except Exception:
        _client = None
    return _client

async def generate_text(prompt: str, *, image_bytes: Optional[bytes] = None,
                        mime_type: Optional[str] = None, timeout: float = 18.0):
    """Return (text, mode). Never propagate provider/configuration errors."""
    client = get_client()
    if client is None:
        return None, "offline"
    try:
        from google.genai import types
        contents = [prompt]
        if image_bytes is not None:
            contents.append(types.Part.from_bytes(data=image_bytes, mime_type=mime_type or "image/jpeg"))
        response = await asyncio.wait_for(
            asyncio.to_thread(
                client.models.generate_content,
                model=MODEL,
                contents=contents,
            ),
            timeout=timeout,
        )
        result = getattr(response, "text", None)
        if result and result.strip():
            return result.strip(), "gemini"
    except Exception:
        pass
    return None, "offline"
