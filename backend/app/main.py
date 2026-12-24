from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import assistant, simplify, vision

app = FastAPI(
    title="Inclusive Accessibility Companion API",
    version="1.0.0",
    description="Privacy-conscious accessibility companion services with offline fallbacks.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_origin_regex=r"^(chrome-extension://.*|extension://.*)$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(assistant.router, prefix="/api/assistant", tags=["assistant"])
app.include_router(simplify.router, prefix="/api/simplify", tags=["simplify"])
app.include_router(vision.router, prefix="/api/vision", tags=["vision"])

@app.get("/api/health")
async def health():
    import os
    return {
        "status": "ok",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
        "model": os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    }
