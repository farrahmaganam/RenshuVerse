import json
import logging
import os
from pathlib import Path
from typing import Literal, Optional

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

load_dotenv(Path(__file__).with_name(".env"))

logger = logging.getLogger(__name__)
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b"

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Python backend is working!"}


class GenerateQuestionsRequest(BaseModel):
    level: Literal["N5", "N4"]
    category: Literal["vocabulary", "kanji", "grammar"]
    count: int = Field(default=5, ge=3, le=8)


class PracticeQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: str = Field(min_length=1, max_length=500)
    choices: list[str] = Field(min_length=4, max_length=4)
    answer: str = Field(min_length=1, max_length=200)
    explanation: str = Field(min_length=1, max_length=1000)

    @model_validator(mode="after")
    def answer_must_be_one_of_the_choices(self):
        if self.answer not in self.choices:
            raise ValueError("answer must match one of the choices")
        if len(set(self.choices)) != len(self.choices):
            raise ValueError("choices must be unique")
        return self


class PracticeQuestionsResponse(BaseModel):
    questions: list[PracticeQuestion] = Field(min_length=3, max_length=8)


async def require_authenticated_user(
    authorization: Optional[str] = Header(default=None),
) -> None:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Sign in to generate practice questions.")

    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Sign in to generate practice questions.")

    supabase_url = os.getenv("SUPABASE_URL")
    supabase_anon_key = os.getenv("SUPABASE_ANON_KEY")
    if not supabase_url or not supabase_anon_key:
        raise HTTPException(
            status_code=503,
            detail="Backend Supabase authentication is not configured.",
        )

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                f"{supabase_url.rstrip('/')}/auth/v1/user",
                headers={
                    "apikey": supabase_anon_key,
                    "Authorization": f"Bearer {token}",
                },
            )
    except httpx.RequestError:
        logger.exception("Could not verify the Supabase session")
        raise HTTPException(
            status_code=503,
            detail="Could not verify your session. Please try again.",
        ) from None

    if response.status_code in (400, 401, 403):
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again.")
    if response.is_error:
        logger.error("Supabase session verification returned HTTP %s", response.status_code)
        raise HTTPException(
            status_code=503,
            detail="Could not verify your session. Please try again.",
        )


async def generate_questions(request: GenerateQuestionsRequest) -> PracticeQuestionsResponse:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="AI practice is not configured. Add GROQ_API_KEY to backend/.env.",
        )

    model = os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL)
    messages = [
        {
            "role": "system",
            "content": (
                "You are a careful Japanese teacher creating accurate, beginner-friendly "
                "JLPT practice. Return only a JSON object with a 'questions' array. "
                "Each question must have exactly these fields: 'question' (string), "
                "'choices' (four distinct answer strings), 'answer' (exactly one choice), "
                "and 'explanation' (simple English explanation). Do not include markdown. "
                "Keep vocabulary and grammar within the requested JLPT level. Avoid "
                "ambiguous questions; ensure the answer and explanation are correct."
            ),
        },
        {
            "role": "user",
            "content": json.dumps(
                {
                    "level": request.level,
                    "category": request.category,
                    "count": request.count,
                    "requirements": [
                        "Generate exactly the requested number of questions.",
                        "Use Japanese text appropriate for the selected category.",
                        "Use four plausible but unambiguous choices per question.",
                        "Explain the correct answer briefly in English.",
                    ],
                    "response_shape": {
                        "questions": [
                            {
                                "question": "The exercise prompt",
                                "choices": ["Choice A", "Choice B", "Choice C", "Choice D"],
                                "answer": "One choice exactly as written above",
                                "explanation": "A concise English explanation",
                            }
                        ]
                    },
                },
                ensure_ascii=False,
            ),
        },
    ]

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                GROQ_API_URL,
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "messages": messages,
                    "response_format": {"type": "json_object"},
                    "temperature": 0.4,
                    "max_completion_tokens": 2500,
                },
            )
            response.raise_for_status()
    except httpx.TimeoutException:
        logger.warning("Groq request timed out")
        raise HTTPException(
            status_code=504,
            detail="Generating questions took too long. Please try again.",
        ) from None
    except httpx.HTTPStatusError as exc:
        logger.error("Groq returned HTTP %s", exc.response.status_code)
        if exc.response.status_code == 429:
            raise HTTPException(
                status_code=503,
                detail="AI service is busy. Please try again shortly.",
            ) from None
        raise HTTPException(
            status_code=502,
            detail="AI service could not generate questions. Please try again.",
        ) from None
    except httpx.RequestError:
        logger.exception("Could not connect to Groq")
        raise HTTPException(
            status_code=502,
            detail="Could not connect to the AI service. Please try again.",
        ) from None

    try:
        completion = response.json()["choices"][0]["message"]["content"]
        if not isinstance(completion, str):
            raise ValueError("AI response content was not text")
        parsed = json.loads(completion)
        result = PracticeQuestionsResponse.model_validate(parsed)
    except (IndexError, KeyError, TypeError, ValueError, json.JSONDecodeError, ValidationError):
        logger.exception("Groq returned an invalid practice-question response")
        raise HTTPException(
            status_code=502,
            detail="AI returned questions in an unexpected format. Please try again.",
        ) from None

    if len(result.questions) != request.count:
        logger.warning(
            "Groq returned %s questions; expected %s",
            len(result.questions),
            request.count,
        )
        raise HTTPException(
            status_code=502,
            detail="AI returned an unexpected number of questions. Please try again.",
        )

    return result


@app.post(
    "/api/practice-questions",
    response_model=PracticeQuestionsResponse,
)
async def create_practice_questions(
    request: GenerateQuestionsRequest,
    _authenticated: None = Depends(require_authenticated_user),
) -> PracticeQuestionsResponse:
    return await generate_questions(request)