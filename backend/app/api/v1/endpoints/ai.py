"""Google Gemini AI-powered endpoints for classification, pricing, recommendations, awareness, and impact."""

from typing import Optional
import uuid

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_optional_current_active_user
from app.core.config import settings
from app.core.rate_limiter import ai_rate_limiter
from app.database.session import get_db
from app.models.user import User
from app.schemas.ai import (
    AIAssistantRequest,
    AIAssistantResponse,
    AIClassifyRequest,
    AIClassifyResponse,
    AIImpactEstimateRequest,
    AIImpactEstimateResponse,
    AIPriceEstimateRequest,
    AIPriceEstimateResponse,
    AIRecyclerRecommendationsResponse,
)
from app.services import ai_service

router = APIRouter(prefix="/ai", tags=["AI Assistant & Intelligence"])


def _enforce_ai_rate_limit(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_current_active_user),
) -> Optional[User]:
    """Rate-limit AI requests per user (or client IP for guests) before invoking Gemini."""
    if current_user is not None:
        key = f"ai:user:{current_user.id}"
    else:
        host = request.client.host if (request.client and request.client.host) else "unknown"
        key = f"ai:ip:{host}"

    ai_rate_limiter.ensure_within_limit(
        key,
        settings.AI_RATE_LIMIT_ATTEMPTS,
        settings.AI_RATE_LIMIT_WINDOW_SECONDS,
        consume=True,
    )
    return current_user


@router.post(
    "/classify",
    response_model=AIClassifyResponse,
    status_code=status.HTTP_200_OK,
    summary="Recognize e-waste category from product details",
    description=(
        "Suggest the closest matching e-waste category using Google Gemini (with deterministic "
        "rule-based fallback) and return a confidence score and explanation for user confirmation."
    ),
)
async def classify_ewaste(
    payload: AIClassifyRequest,
    _viewer: Optional[User] = Depends(_enforce_ai_rate_limit),
    db: Session = Depends(get_db),
) -> AIClassifyResponse:
    return await ai_service.classify_ewaste(db, payload)


@router.post(
    "/price-estimate",
    response_model=AIPriceEstimateResponse,
    status_code=status.HTTP_200_OK,
    summary="Estimate resale or recycling price range",
    description=(
        "Estimate a non-binding resale/recycling INR price range and explain pricing factors. "
        "Results are strictly illustrative estimates, never guaranteed offers or automatic payments."
    ),
)
async def estimate_price(
    payload: AIPriceEstimateRequest,
    _viewer: Optional[User] = Depends(_enforce_ai_rate_limit),
) -> AIPriceEstimateResponse:
    return await ai_service.estimate_price(payload)


@router.get(
    "/recycler-recommendations",
    response_model=AIRecyclerRecommendationsResponse,
    status_code=status.HTTP_200_OK,
    summary="Recommend suitable verified recyclers",
    description=(
        "Rank registered recyclers by prioritizing verified facilities, category match, "
        "location/pincode proximity, and customer ratings."
    ),
)
async def recommend_recyclers(
    category: Optional[str] = Query(default=None, max_length=120),
    city: Optional[str] = Query(default=None, max_length=100),
    pincode: Optional[str] = Query(default=None, max_length=20),
    latitude: Optional[float] = Query(default=None, ge=-90, le=90),
    longitude: Optional[float] = Query(default=None, ge=-180, le=180),
    max_results: int = Query(default=5, ge=1, le=20),
    _viewer: Optional[User] = Depends(_enforce_ai_rate_limit),
    db: Session = Depends(get_db),
) -> AIRecyclerRecommendationsResponse:
    return await ai_service.recommend_recyclers(
        db,
        category=category,
        city=city,
        pincode=pincode,
        latitude=latitude,
        longitude=longitude,
        max_results=max_results,
    )


@router.post(
    "/assistant",
    response_model=AIAssistantResponse,
    status_code=status.HTTP_200_OK,
    summary="Ask the E-Waste Awareness Assistant",
    description=(
        "Provide practical guidance on responsible e-waste disposal and explain harms of unsafe "
        "disposal without unsupported legal or scientific claims."
    ),
)
async def awareness_assistant(
    payload: AIAssistantRequest,
    _viewer: Optional[User] = Depends(_enforce_ai_rate_limit),
) -> AIAssistantResponse:
    return await ai_service.ask_awareness_assistant(payload)


@router.post(
    "/impact-estimate",
    response_model=AIImpactEstimateResponse,
    status_code=status.HTTP_200_OK,
    summary="Calculate estimated environmental impact",
    description=(
        "Compute estimated CO2e avoided, landfill diversion, and material recovery from "
        "documented, configurable category factors along with formulas and assumptions."
    ),
)
async def estimate_environmental_impact(
    payload: AIImpactEstimateRequest,
    viewer: Optional[User] = Depends(_enforce_ai_rate_limit),
    db: Session = Depends(get_db),
) -> AIImpactEstimateResponse:
    return await ai_service.calculate_environmental_impact(
        db,
        payload=payload,
        viewer=viewer,
    )
