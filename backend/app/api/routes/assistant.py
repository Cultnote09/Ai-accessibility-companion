import json
import re
from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import List, Literal
from app.services.gemini_service import generate_text

router = APIRouter()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)
    history: List[ChatMessage] = Field(default_factory=list, max_length=20)
    response_length: Literal["concise", "standard", "detailed"] = "standard"
    language: str = "en-US"


class ChatResponse(BaseModel):
    response: str
    mode: str


class TaskRequest(BaseModel):
    goal: str = Field(min_length=1, max_length=2000)
    language: str = "en-US"


class TaskResponse(BaseModel):
    goal: str
    steps: List[str]
    mode: str


class TaskStuckRequest(BaseModel):
    goal: str = Field(min_length=1, max_length=2000)
    current_step: str = Field(min_length=1, max_length=1000)
    step_index: int = 0


class TaskStuckResponse(BaseModel):
    advice: str
    mode: str


def local_reply(message: str) -> str:
    q = message.lower()
    if any(x in q for x in ["hello", "hi", "hey"]):
        return "Hello! I’m your accessibility companion. Tell me what you’re trying to do, and I’ll help break it into clear steps."
    if "keyboard" in q:
        return "Try using Tab to move between controls, Shift + Tab to move backwards, Enter or Space to activate a control, and Escape to close a dialog."
    if "read" in q or "dyslexia" in q:
        return "You can open Simplify to shorten text, choose Dyslexia-friendly formatting, and hear one sentence at a time."
    if "vision" in q or "image" in q:
        return "Open Vision, tap Capture or Choose image, and select Concise, Tell me more, or Read text."
    return "I can help with navigating this app, reading support, captions, voice controls, and breaking down tasks. This is the local assistant fallback."


def local_task_steps(goal: str) -> List[str]:
    clean = goal.strip().rstrip(".")
    return [
        f"Take a deep breath and gather anything you need for: {clean}.",
        "Pick just the very first small action and focus only on that.",
        "Complete that first part, then check how you feel before moving on.",
        "Continue one small piece at a time until the goal is finished.",
    ]


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest):
    history = "\n".join(f"{m.role}: {m.content}" for m in payload.history[-12:])
    length_instruction = {
        "concise": "Keep your answer very short (1-2 sentences).",
        "standard": "Use plain language and short paragraphs.",
        "detailed": "Give a thorough, clearly structured explanation.",
    }[payload.response_length]
    prompt = (
        f"You are a kind, practical accessibility assistant. {length_instruction} "
        f"Respond in language '{payload.language}'. Respect user autonomy, do not diagnose, "
        "and if an emergency is described, encourage contacting local emergency services or a trusted person. "
        f"\nConversation:\n{history}\nuser: {payload.message}"
    )
    answer, mode = await generate_text(prompt)
    if not answer:
        answer, mode = local_reply(payload.message), "offline"
    return ChatResponse(response=answer, mode=mode)


@router.post("/task", response_model=TaskResponse)
async def break_down_task(payload: TaskRequest):
    prompt = (
        f"Break the following goal into 4 to 7 very small, concrete, numbered steps for someone who benefits from "
        f"clear cognitive support. Respond in language '{payload.language}' as a JSON array of strings only, no markdown:\n\nGoal: {payload.goal}"
    )
    answer, mode = await generate_text(prompt)
    steps: List[str] = []
    if answer:
        try:
            cleaned = re.sub(r"^```(?:json)?|```$", "", answer.strip(), flags=re.MULTILINE).strip()
            parsed = json.loads(cleaned)
            if isinstance(parsed, list):
                steps = [str(x).strip() for x in parsed if str(x).strip()]
        except Exception:
            steps = [
                re.sub(r"^\d+[\).\s-]+", "", ln).strip()
                for ln in answer.splitlines()
                if ln.strip()
            ]
    if not steps:
        steps = local_task_steps(payload.goal)
        mode = "offline"
    return TaskResponse(goal=payload.goal, steps=steps, mode=mode)


@router.post("/task/stuck", response_model=TaskStuckResponse)
async def task_stuck(payload: TaskStuckRequest):
    prompt = (
        f"A user is working on the goal '{payload.goal}' and is stuck on step {payload.step_index + 1}: "
        f"'{payload.current_step}'. Give 2 gentle, super-tiny sub-steps or an easier alternative in plain language."
    )
    answer, mode = await generate_text(prompt)
    if not answer:
        answer = (
            f"That's okay — let's make step {payload.step_index + 1} smaller: "
            f"1) Spend just 30 seconds preparing what you need for '{payload.current_step}'. "
            "2) If it feels too big, skip to the next step or ask someone nearby for a quick hand."
        )
        mode = "offline"
    return TaskStuckResponse(advice=answer, mode=mode)
