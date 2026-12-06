"""Pydantic schemas for Google Gemini AI classification, pricing, recommendations, assistant, and impact."""

from decimal import Decimal
from typing import List, Literal, Optional
import uuid

from pydantic import BaseModel, Field, field_validator, model_validator

from app.models.enums import ListingCondition
from app.schemas.recycler import RecyclerPublic


def _clean_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class AIClassifyRequest(BaseModel):
    """Input payload for AI e-waste category recognition."""

    product_name: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    brand: Optional[str] = Field(default=None, max_length=100)

    @field_validator("product_name", "description", "brand", mode="before")
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class AICategoryCandidate(BaseModel):
    """Suggested or alternative e-waste category candidate."""

    category_id: Optional[uuid.UUID] = None
    category_name: str
    confidence_score: float = Field(..., ge=0.0, le=1.0)


class AIClassifyResponse(BaseModel):
    """Category prediction with confidence score, explanation, and explicit confirmation prompt."""

    category_id: uuid.UUID
    suggested_category: str
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    explanation: str
    alternatives: List[AICategoryCandidate] = Field(default_factory=list)
    requires_user_confirmation: bool = True
    confirmation_prompt: str
    source: Literal["gemini", "fallback_rules"]


class AIPriceEstimateRequest(BaseModel):
    """Input payload for estimated resale/recycling price range."""

    category: str = Field(..., min_length=2, max_length=120)
    brand: Optional[str] = Field(default=None, max_length=100)
    model: Optional[str] = Field(default=None, max_length=120)
    condition: ListingCondition
    age_years: Optional[float] = Field(default=None, ge=0.0, le=50.0)
    quantity: int = Field(default=1, ge=1, le=1000)
    description: Optional[str] = Field(default=None, max_length=1500)

    @field_validator("category", "brand", "model", "description", mode="before")
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class AIPriceEstimateResponse(BaseModel):
    """Illustrative price range estimate (explicitly non-binding and separate from offers)."""

    estimated_low: Decimal
    estimated_high: Decimal
    estimated_average: Decimal
    currency: str = "INR"
    factors_affecting_estimate: List[str] = Field(default_factory=list)
    explanation: str
    is_estimate: bool = True
    guaranteed_price: bool = False
    disclaimer: str
    source: Literal["gemini", "fallback_rules"]


class RecyclerRecommendationItem(BaseModel):
    """Ranked recycler recommendation prioritizing verified facilities."""

    recycler: RecyclerPublic
    match_score: float = Field(..., ge=0.0, le=100.0)
    match_reasons: List[str] = Field(default_factory=list)
    distance_km: Optional[float] = None
    is_verified: bool


class AIRecyclerRecommendationsResponse(BaseModel):
    """AI-assisted recycler recommendations prioritizing verified recyclers."""

    items: List[RecyclerRecommendationItem]
    total_candidates: int
    prioritized_verified: bool = True
    summary: str
    source: Literal["gemini", "fallback_rules"]


class AIAssistantRequest(BaseModel):
    """Question payload for the E-Waste Awareness Assistant."""

    question: str = Field(..., min_length=3, max_length=1500)
    device_type: Optional[str] = Field(default=None, max_length=120)
    region: Optional[str] = Field(default=None, max_length=120)

    @field_validator("question", "device_type", "region", mode="before")
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class AIAssistantResponse(BaseModel):
    """Responsible disposal guidance without unsupported environmental or legal claims."""

    answer: str
    why_unsafe_disposal_is_harmful: List[str] = Field(default_factory=list)
    safe_disposal_steps: List[str] = Field(default_factory=list)
    disclaimer: str
    source: Literal["gemini", "fallback_knowledge_base"]


class ImpactItemInput(BaseModel):
    """Single item entry for environmental impact calculation."""

    category: str = Field(..., min_length=2, max_length=120)
    weight_kg: Optional[Decimal] = Field(default=None, gt=0, le=Decimal("50000"))
    quantity: int = Field(default=1, ge=1, le=10000)
    condition: Optional[ListingCondition] = None

    @field_validator("category", mode="before")
    @classmethod
    def trim_category(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class AIImpactEstimateRequest(BaseModel):
    """Request environmental impact calculation from items or an existing listing."""

    listing_id: Optional[uuid.UUID] = None
    items: List[ImpactItemInput] = Field(default_factory=list, max_length=50)

    @model_validator(mode="after")
    def ensure_items_or_listing(self) -> "AIImpactEstimateRequest":
        if self.listing_id is None and not self.items:
            raise ValueError("Provide either 'listing_id' or at least one item in 'items'.")
        return self


class ImpactItemBreakdown(BaseModel):
    """Documented per-item calculation breakdown."""

    category: str
    quantity: int
    assumed_unit_weight_kg: Decimal
    total_weight_kg: Decimal
    co2e_factor_kg_per_kg: Decimal
    estimated_co2e_avoided_kg: Decimal
    estimated_landfill_diverted_kg: Decimal
    estimated_recoverable_materials_kg: Decimal
    factor_note: str


class AIImpactEstimateResponse(BaseModel):
    """Environmental impact estimate clearly marked as model-based, not lab-measured."""

    total_items: int
    total_weight_kg: Decimal
    estimated_co2e_avoided_kg: Decimal
    estimated_landfill_diverted_kg: Decimal
    estimated_recoverable_materials_kg: Decimal
    calculation_method: str
    assumptions: List[str]
    item_breakdown: List[ImpactItemBreakdown]
    educational_summary: str
    is_scientifically_measured: bool = False
    disclaimer: str
    source: Literal["gemini", "deterministic_factors"]
