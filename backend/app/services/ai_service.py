"""AI service orchestrating Google Gemini API calls, strict validation, and safe fallbacks."""

from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Dict, List, Optional, Tuple
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.category import EWasteCategory
from app.models.enums import AccountStatus, ListingCondition, RecyclerVerificationStatus
from app.models.recycler_profile import RecyclerProfile
from app.models.user import User
from app.schemas.ai import (
    AIAssistantRequest,
    AIAssistantResponse,
    AICategoryCandidate,
    AIClassifyRequest,
    AIClassifyResponse,
    AIImpactEstimateRequest,
    AIImpactEstimateResponse,
    AIPriceEstimateRequest,
    AIPriceEstimateResponse,
    AIRecyclerRecommendationsResponse,
    ImpactItemBreakdown,
    ImpactItemInput,
    RecyclerRecommendationItem,
)
from app.services import listing_service
from app.services.ai_impact_factors import get_impact_factor
from app.services.gemini_client import (
    GeminiUnavailableError,
    generate_structured_json,
    is_gemini_configured,
)
from app.services.recycler_service import (
    _get_processing_stats_map,
    _haversine_km,
    serialize_recycler_public,
)

_CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "Mobile phones": ["phone", "smartphone", "iphone", "galaxy", "pixel", "oneplus", "mobile", "handset"],
    "Laptops": ["laptop", "macbook", "thinkpad", "latitude", "notebook", "ultrabook", "chromebook"],
    "Computers": ["desktop", "pc", "workstation", "server", "imac", "cpu tower", "all-in-one"],
    "Batteries": ["battery", "lithium", "li-ion", "ups", "cell", "power bank", "lead-acid"],
    "Televisions": ["tv", "television", "oled", "qled", "bravia", "smart tv", "led tv"],
    "Printers": ["printer", "scanner", "laserjet", "inkjet", "multifunction", "toner"],
    "Refrigerators": ["refrigerator", "fridge", "freezer", "cooler", "chiller"],
    "Electronic accessories": ["charger", "cable", "adapter", "keyboard", "mouse", "router", "headphone"],
    "Circuit boards": ["pcb", "circuit board", "motherboard", "logic board", "ram", "gpu", "processor"],
}

_BASE_CATEGORY_PRICES_INR: Dict[str, Decimal] = {
    "mobile phones": Decimal("8500"),
    "laptops": Decimal("22000"),
    "computers": Decimal("14000"),
    "batteries": Decimal("1800"),
    "televisions": Decimal("11000"),
    "printers": Decimal("3500"),
    "refrigerators": Decimal("9000"),
    "electronic accessories": Decimal("800"),
    "circuit boards": Decimal("2500"),
    "other electronic waste": Decimal("1500"),
}

_CONDITION_MULTIPLIER: Dict[ListingCondition, Decimal] = {
    ListingCondition.WORKING: Decimal("1.00"),
    ListingCondition.REFURBISHABLE: Decimal("0.65"),
    ListingCondition.PARTS_ONLY: Decimal("0.30"),
    ListingCondition.SCRAP: Decimal("0.12"),
}

_PREMIUM_BRANDS = {"apple", "dell", "lenovo", "hp", "samsung", "sony", "lg", "asus"}


def _round2(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _fallback_classify(
    categories_by_lower: Dict[str, EWasteCategory],
    payload: AIClassifyRequest,
) -> Tuple[EWasteCategory, float, str, List[AICategoryCandidate]]:
    haystack = " ".join(
        filter(None, [payload.product_name, payload.brand, payload.description])
    ).lower()

    scored: List[Tuple[str, int]] = []
    for cat_name, keywords in _CATEGORY_KEYWORDS.items():
        hits = sum(1 for kw in keywords if kw in haystack)
        if hits > 0:
            scored.append((cat_name, hits))

    scored.sort(key=lambda pair: pair[1], reverse=True)
    if scored:
        best_name, best_hits = scored[0]
        matched_cat = categories_by_lower.get(best_name.lower())
        if matched_cat is not None:
            confidence = min(0.88, 0.62 + 0.08 * best_hits)
            alts = [
                AICategoryCandidate(
                    category_id=categories_by_lower[name.lower()].id,
                    category_name=name,
                    confidence_score=round(min(0.75, 0.45 + 0.06 * hits), 2),
                )
                for name, hits in scored[1:3]
                if name.lower() in categories_by_lower
            ]
            return (
                matched_cat,
                round(confidence, 2),
                f"Matched product keywords in '{payload.product_name}' to '{matched_cat.category_name}'.",
                alts,
            )

    fallback_cat = categories_by_lower.get("other electronic waste") or next(
        iter(categories_by_lower.values())
    )
    return (
        fallback_cat,
        0.55,
        "No strong device-specific keywords matched; defaulted to general e-waste category for manual confirmation.",
        [],
    )


async def classify_ewaste(db: Session, payload: AIClassifyRequest) -> AIClassifyResponse:
    """Suggest the best matching e-waste category using Gemini with rule-based fallback."""
    categories = listing_service.ensure_default_categories(db)
    categories_by_lower = {c.category_name.lower(): c for c in categories}
    allowed_names = [c.category_name for c in categories]

    if is_gemini_configured():
        schema = {
            "type": "object",
            "properties": {
                "suggested_category": {"type": "string"},
                "confidence_score": {"type": "number"},
                "explanation": {"type": "string"},
                "alternatives": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "category_name": {"type": "string"},
                            "confidence_score": {"type": "number"},
                        },
                        "required": ["category_name", "confidence_score"],
                    },
                },
            },
            "required": ["suggested_category", "confidence_score", "explanation"],
        }
        system_prompt = (
            "You classify electronic waste items into one exact EcoExchange AI platform category. "
            f"Allowed categories ONLY: {', '.join(allowed_names)}. "
            "Never invent new category names. Return concise factual reasoning."
        )
        user_prompt = (
            f"Product name: {payload.product_name}\n"
            f"Brand: {payload.brand or 'Not specified'}\n"
            f"Description: {payload.description or 'Not provided'}"
        )
        try:
            raw = await generate_structured_json(
                system_instruction=system_prompt,
                user_prompt=user_prompt,
                response_schema=schema,
                temperature=0.1,
            )
            suggested_raw = str(raw.get("suggested_category", "")).strip().lower()
            matched_cat = categories_by_lower.get(suggested_raw)
            explanation = str(raw.get("explanation", "")).strip()
            confidence = float(raw.get("confidence_score", 0.0))
            if matched_cat is not None and explanation and 0.0 <= confidence <= 1.0:
                alternatives: List[AICategoryCandidate] = []
                for alt in (raw.get("alternatives") or [])[:3]:
                    if not isinstance(alt, dict):
                        continue
                    alt_name = str(alt.get("category_name", "")).strip().lower()
                    alt_cat = categories_by_lower.get(alt_name)
                    if alt_cat and alt_cat.id != matched_cat.id:
                        alt_conf = max(0.0, min(1.0, float(alt.get("confidence_score", 0.3))))
                        alternatives.append(
                            AICategoryCandidate(
                                category_id=alt_cat.id,
                                category_name=alt_cat.category_name,
                                confidence_score=round(alt_conf, 2),
                            )
                        )
                return AIClassifyResponse(
                    category_id=matched_cat.id,
                    suggested_category=matched_cat.category_name,
                    confidence_score=round(confidence, 2),
                    explanation=explanation,
                    alternatives=alternatives,
                    requires_user_confirmation=True,
                    confirmation_prompt=(
                        f"Suggested category: '{matched_cat.category_name}'. "
                        "Please confirm or select another category before creating your listing."
                    ),
                    source="gemini",
                )
        except (GeminiUnavailableError, ValueError, TypeError):
            pass

    fallback_cat, confidence, explanation, alts = _fallback_classify(categories_by_lower, payload)
    return AIClassifyResponse(
        category_id=fallback_cat.id,
        suggested_category=fallback_cat.category_name,
        confidence_score=confidence,
        explanation=explanation,
        alternatives=alts,
        requires_user_confirmation=True,
        confirmation_prompt=(
            f"Suggested category: '{fallback_cat.category_name}'. "
            "Please confirm or select another category before creating your listing."
        ),
        source="fallback_rules",
    )


def _fallback_price_estimate(
    payload: AIPriceEstimateRequest,
) -> Tuple[Decimal, Decimal, Decimal, List[str], str]:
    cat_key = payload.category.strip().lower()
    base = _BASE_CATEGORY_PRICES_INR.get(cat_key, Decimal("1500"))
    for known_key, known_val in _BASE_CATEGORY_PRICES_INR.items():
        if known_key in cat_key or cat_key in known_key:
            base = known_val
            break

    cond_factor = _CONDITION_MULTIPLIER[payload.condition]
    brand_lower = (payload.brand or "").strip().lower()
    brand_factor = Decimal("1.15") if brand_lower in _PREMIUM_BRANDS else Decimal("1.00")

    age_years = Decimal(str(payload.age_years or 2.0))
    depreciation = max(Decimal("0.35"), Decimal("1.00") - (age_years * Decimal("0.10")))

    unit_avg = base * cond_factor * brand_factor * depreciation
    avg = _round2(unit_avg * Decimal(payload.quantity))
    low = _round2(avg * Decimal("0.80"))
    high = _round2(avg * Decimal("1.20"))

    factors = [
        f"Category baseline: {payload.category}",
        f"Working condition: {payload.condition.value}",
        f"Quantity: {payload.quantity} unit(s)",
    ]
    if payload.brand:
        factors.append(f"Brand recognition: {payload.brand}")
    if payload.age_years is not None:
        factors.append(f"Estimated device age: {payload.age_years} year(s)")

    explanation = (
        f"Rule-based estimate computed from category '{payload.category}', "
        f"condition '{payload.condition.value}', and {payload.quantity} unit(s)."
    )
    return low, high, avg, factors, explanation


async def estimate_price(payload: AIPriceEstimateRequest) -> AIPriceEstimateResponse:
    """Estimate resale or recycling price range using Gemini with validated deterministic fallback."""
    disclaimer = (
        "Illustrative estimate only — not a guaranteed price, market appraisal, or offer. "
        "Actual purchase prices depend on independent offers from verified recyclers."
    )

    if is_gemini_configured():
        schema = {
            "type": "object",
            "properties": {
                "estimated_low": {"type": "number"},
                "estimated_high": {"type": "number"},
                "estimated_average": {"type": "number"},
                "factors_affecting_estimate": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "explanation": {"type": "string"},
            },
            "required": [
                "estimated_low",
                "estimated_high",
                "estimated_average",
                "factors_affecting_estimate",
                "explanation",
            ],
        }
        system_prompt = (
            "You estimate indicative INR e-waste resale or recycling value ranges. "
            "Never guarantee prices or claim binding offers. Return realistic non-negative INR numbers "
            "where estimated_low <= estimated_average <= estimated_high."
        )
        user_prompt = (
            f"Category: {payload.category}\n"
            f"Brand: {payload.brand or 'Unknown'}\n"
            f"Model: {payload.model or 'Unknown'}\n"
            f"Condition: {payload.condition.value}\n"
            f"Age (years): {payload.age_years if payload.age_years is not None else 'Unknown'}\n"
            f"Quantity: {payload.quantity}\n"
            f"Description: {payload.description or 'Not provided'}"
        )
        try:
            raw = await generate_structured_json(
                system_instruction=system_prompt,
                user_prompt=user_prompt,
                response_schema=schema,
                temperature=0.2,
            )
            low = _round2(Decimal(str(raw["estimated_low"])))
            high = _round2(Decimal(str(raw["estimated_high"])))
            avg = _round2(Decimal(str(raw["estimated_average"])))
            factors = [
                str(f).strip()
                for f in (raw.get("factors_affecting_estimate") or [])
                if str(f).strip()
            ]
            explanation = str(raw.get("explanation", "")).strip()
            if (
                Decimal("0") <= low <= avg <= high
                and high > Decimal("0")
                and factors
                and explanation
            ):
                return AIPriceEstimateResponse(
                    estimated_low=low,
                    estimated_high=high,
                    estimated_average=avg,
                    currency="INR",
                    factors_affecting_estimate=factors[:8],
                    explanation=explanation,
                    is_estimate=True,
                    guaranteed_price=False,
                    disclaimer=disclaimer,
                    source="gemini",
                )
        except (GeminiUnavailableError, KeyError, ValueError, TypeError, ArithmeticError):
            pass

    low, high, avg, factors, explanation = _fallback_price_estimate(payload)
    return AIPriceEstimateResponse(
        estimated_low=low,
        estimated_high=high,
        estimated_average=avg,
        currency="INR",
        factors_affecting_estimate=factors,
        explanation=explanation,
        is_estimate=True,
        guaranteed_price=False,
        disclaimer=disclaimer,
        source="fallback_rules",
    )


async def recommend_recyclers(
    db: Session,
    *,
    category: Optional[str] = None,
    city: Optional[str] = None,
    pincode: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    max_results: int = 5,
) -> AIRecyclerRecommendationsResponse:
    """Rank recyclers prioritizing admin-verified facilities, category coverage, location, and rating."""
    candidates = list(
        db.scalars(
            select(RecyclerProfile)
            .join(RecyclerProfile.user)
            .options(selectinload(RecyclerProfile.user))
            .where(User.account_status == AccountStatus.ACTIVE)
        ).all()
    )

    scored: List[Tuple[bool, float, Optional[float], RecyclerProfile, List[str]]] = []
    norm_cat = category.strip().lower() if category else None
    norm_city = city.strip().lower() if city else None
    norm_pin = pincode.strip() if pincode else None

    for rec in candidates:
        reasons: List[str] = []
        is_verified = rec.verification_status == RecyclerVerificationStatus.VERIFIED
        score = 0.0

        if is_verified:
            score += 50.0
            reasons.append("Verified authorized recycler")
        else:
            reasons.append(f"Verification status: {rec.verification_status.value}")

        if norm_cat:
            cats = [c.lower() for c in (rec.service_categories or [])]
            if any(norm_cat in c or c in norm_cat for c in cats):
                score += 25.0
                reasons.append(f"Handles '{category}' e-waste")

        covered_pins = {rec.pincode} | set(rec.service_pincodes or [])
        if norm_pin and norm_pin in covered_pins:
            score += 20.0
            reasons.append(f"Services pincode {norm_pin}")
        elif norm_city and rec.city and norm_city in rec.city.lower():
            score += 12.0
            reasons.append(f"Located in {rec.city}")

        dist_km: Optional[float] = None
        if (
            latitude is not None
            and longitude is not None
            and rec.latitude is not None
            and rec.longitude is not None
        ):
            dist_km = _haversine_km(latitude, longitude, float(rec.latitude), float(rec.longitude))
            if dist_km <= 50.0:
                proximity_bonus = max(0.0, 15.0 * (1.0 - dist_km / 50.0))
                score += proximity_bonus
                reasons.append(f"{dist_km} km away")

        rating_score = min(10.0, float(rec.rating) * 2.0)
        if rating_score > 0:
            score += rating_score
            reasons.append(f"Customer rating {rec.rating}/5 ({rec.review_count} reviews)")

        scored.append((is_verified, round(score, 2), dist_km, rec, reasons))

    scored.sort(
        key=lambda row: (
            0 if row[0] else 1,
            -row[1],
            row[2] if row[2] is not None else float("inf"),
        )
    )

    top_rows = scored[:max_results]
    stats_map = _get_processing_stats_map(db, [row[3].user_id for row in top_rows])

    items = [
        RecyclerRecommendationItem(
            recycler=serialize_recycler_public(
                rec,
                stats=stats_map.get(rec.user_id),
                distance_km=dist_km,
            ),
            match_score=min(100.0, score),
            match_reasons=reasons,
            distance_km=dist_km,
            is_verified=is_verified,
        )
        for is_verified, score, dist_km, rec, reasons in top_rows
    ]

    summary = (
        f"Ranked {len(items)} recycler(s) from {len(candidates)} active partner(s), "
        "prioritizing verified authorization, category coverage, location fit, and ratings."
        if items
        else "No active recyclers currently match your repository directory."
    )
    source = "fallback_rules"

    if items and is_gemini_configured():
        public_digest = [
            {
                "business_name": it.recycler.business_name,
                "verified": it.is_verified,
                "city": it.recycler.city,
                "rating": str(it.recycler.rating),
                "reasons": it.match_reasons,
            }
            for it in items
        ]
        try:
            raw = await generate_structured_json(
                system_instruction=(
                    "Summarize these pre-ranked recycler recommendations in 1-2 factual sentences. "
                    "Only state facts from the supplied JSON and prioritize verified recyclers."
                ),
                user_prompt=f"Candidates: {public_digest}",
                response_schema={
                    "type": "object",
                    "properties": {"summary": {"type": "string"}},
                    "required": ["summary"],
                },
                temperature=0.2,
            )
            ai_summary = str(raw.get("summary", "")).strip()
            if ai_summary:
                summary = ai_summary
                source = "gemini"
        except (GeminiUnavailableError, ValueError, TypeError):
            pass

    return AIRecyclerRecommendationsResponse(
        items=items,
        total_candidates=len(candidates),
        prioritized_verified=True,
        summary=summary,
        source=source,  # type: ignore[arg-type]
    )


def _fallback_awareness_response(payload: AIAssistantRequest) -> Tuple[str, List[str], List[str]]:
    text = f"{payload.question} {payload.device_type or ''}".lower()

    if any(k in text for k in ("battery", "lithium", "power bank", "swollen")):
        return (
            "Batteries and battery-powered devices should never go into household trash or curbside bins. "
            "Keep terminals insulated and hand them directly to an authorized e-waste collection partner.",
            [
                "Damaged or crushed lithium-ion batteries can short-circuit and cause fires in waste trucks or landfills.",
                "Electrolytes and heavy metals (such as cobalt, nickel, or lead) can leach into soil and groundwater.",
            ],
            [
                "Tape exposed battery terminals with non-conductive electrical tape before storage or handoff.",
                "Do not puncture, bend, or submerge a swollen battery; store it in a cool, dry container away from flammables.",
                "Schedule pickup or drop-off with a verified recycler listed on EcoExchange AI.",
            ],
        )

    if any(k in text for k in ("phone", "laptop", "computer", "tablet", "hard drive", "data")):
        return (
            "Before recycling or reselling phones, laptops, or storage drives, back up your files, sign out of cloud locks, "
            "and wipe personal data before handing the device to an authorized refurbisher or recycler.",
            [
                "Dumping electronics in mixed landfill wastes recoverable metals like copper, gold, and aluminum.",
                "Informal burning or acid-stripping releases toxic fumes and heavy-metal particulates harmful to workers and communities.",
            ],
            [
                "Back up important data and perform a full factory reset or certified storage wipe.",
                "Remove SIM cards, SD memory cards, and cloud activation locks.",
                "Route the device through a verified EcoExchange AI recycler for safe refurbishment or material recovery.",
            ],
        )

    return (
        "Unused electronics contain both hazardous substances and valuable recoverable materials, so they should always "
        "be routed through authorized recyclers or refurbishers rather than general household waste.",
        [
            "Electronics can contain hazardous materials (such as lead, mercury, cadmium, or brominated flame retardants) that contaminate soil and water if landfilled.",
            "Informal dismantling or open burning exposes people to toxic emissions and forfeits circular material recovery.",
        ],
        [
            "Keep broken screens, lamps, and batteries intact and separate from regular municipal trash.",
            "Erase personal data from any smart device prior to handoff.",
            "List usable or scrap items on EcoExchange AI or search for a nearby verified recycler.",
        ],
    )


async def ask_awareness_assistant(payload: AIAssistantRequest) -> AIAssistantResponse:
    """Answer responsible e-waste disposal questions using Gemini with factual guardrails and fallback."""
    disclaimer = (
        "Informational guidance only — not legal or regulatory advice. Local municipal rules and "
        "drop-off requirements vary by jurisdiction; confirm requirements with local authorities."
    )

    if is_gemini_configured():
        schema = {
            "type": "object",
            "properties": {
                "answer": {"type": "string"},
                "why_unsafe_disposal_is_harmful": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "safe_disposal_steps": {
                    "type": "array",
                    "items": {"type": "string"},
                },
            },
            "required": [
                "answer",
                "why_unsafe_disposal_is_harmful",
                "safe_disposal_steps",
            ],
        }
        system_prompt = (
            "You are the EcoExchange AI E-Waste Awareness Assistant. Answer questions clearly about "
            "responsible electronics reuse and recycling. Explain why unsafe disposal is harmful and "
            "give practical safe disposal steps. Strict rule: NEVER invent laws, fine amounts, statistics, "
            "or unverified scientific percentages. If jurisdiction rules vary, state that plainly."
        )
        user_prompt = (
            f"Question: {payload.question}\n"
            f"Device type: {payload.device_type or 'General electronics'}\n"
            f"Region: {payload.region or 'Not specified'}"
        )
        try:
            raw = await generate_structured_json(
                system_instruction=system_prompt,
                user_prompt=user_prompt,
                response_schema=schema,
                temperature=0.3,
            )
            answer = str(raw.get("answer", "")).strip()
            harms = [
                str(x).strip()
                for x in (raw.get("why_unsafe_disposal_is_harmful") or [])
                if str(x).strip()
            ]
            steps = [
                str(x).strip()
                for x in (raw.get("safe_disposal_steps") or [])
                if str(x).strip()
            ]
            if answer and harms and steps:
                return AIAssistantResponse(
                    answer=answer,
                    why_unsafe_disposal_is_harmful=harms[:5],
                    safe_disposal_steps=steps[:6],
                    disclaimer=disclaimer,
                    source="gemini",
                )
        except (GeminiUnavailableError, ValueError, TypeError):
            pass

    answer, harms, steps = _fallback_awareness_response(payload)
    return AIAssistantResponse(
        answer=answer,
        why_unsafe_disposal_is_harmful=harms,
        safe_disposal_steps=steps,
        disclaimer=disclaimer,
        source="fallback_knowledge_base",
    )


async def calculate_environmental_impact(
    db: Session,
    *,
    payload: AIImpactEstimateRequest,
    viewer: Optional[User] = None,
) -> AIImpactEstimateResponse:
    """
    Calculate environmental impact deterministically from documented/configurable category factors.
    Never claims results are scientifically measured; optionally uses Gemini only to phrase summary text.
    """
    resolved_items: List[ImpactItemInput] = list(payload.items)

    if payload.listing_id is not None:
        listing = listing_service.get_listing_for_viewer(
            db,
            listing_id=payload.listing_id,
            viewer=viewer,
        )
        resolved_items.append(
            ImpactItemInput(
                category=(
                    listing.category.category_name
                    if listing.category is not None
                    else "Other electronic waste"
                ),
                weight_kg=listing.weight,
                quantity=listing.quantity,
                condition=listing.condition,
            )
        )

    breakdowns: List[ImpactItemBreakdown] = []
    total_items = 0
    total_weight = Decimal("0.00")
    total_co2e = Decimal("0.00")
    total_diverted = Decimal("0.00")
    total_recovered = Decimal("0.00")

    for item in resolved_items:
        factor = get_impact_factor(item.category)
        unit_weight = item.weight_kg if item.weight_kg is not None else factor.default_unit_weight_kg
        item_weight = _round2(unit_weight * Decimal(item.quantity))
        item_co2e = _round2(item_weight * factor.co2e_avoided_per_kg)
        item_diverted = _round2(item_weight * factor.landfill_diversion_ratio)
        item_recovered = _round2(item_weight * factor.recoverable_material_ratio)

        total_items += item.quantity
        total_weight += item_weight
        total_co2e += item_co2e
        total_diverted += item_diverted
        total_recovered += item_recovered

        breakdowns.append(
            ImpactItemBreakdown(
                category=item.category,
                quantity=item.quantity,
                assumed_unit_weight_kg=_round2(unit_weight),
                total_weight_kg=item_weight,
                co2e_factor_kg_per_kg=factor.co2e_avoided_per_kg,
                estimated_co2e_avoided_kg=item_co2e,
                estimated_landfill_diverted_kg=item_diverted,
                estimated_recoverable_materials_kg=item_recovered,
                factor_note=factor.note,
            )
        )

    calculation_method = (
        "For each item: total_weight_kg = unit_weight_kg * quantity; "
        "estimated_co2e_avoided_kg = total_weight_kg * category_co2e_factor; "
        "estimated_landfill_diverted_kg = total_weight_kg * category_diversion_ratio; "
        "estimated_recoverable_materials_kg = total_weight_kg * category_recovery_ratio."
    )
    assumptions = [
        "Configured category default weights are applied whenever exact device weight is omitted.",
        "Assumes items are processed by an authorized recycler rather than landfilled or informally burned.",
        "Category emissions and recovery ratios are configurable planning constants and vary by actual recycler process efficiency.",
    ]
    disclaimer = (
        "Planning estimate only: these numbers are derived from configurable category assumptions "
        "and are NOT scientifically measured or laboratory-audited lifecycle results."
    )

    summary = (
        f"Routing {total_items} item(s) ({_round2(total_weight)} kg) through authorized recycling "
        f"yields an estimated {_round2(total_diverted)} kg diverted from landfill and roughly "
        f"{_round2(total_co2e)} kg CO2e avoided under current platform assumptions."
    )
    source = "deterministic_factors"

    if is_gemini_configured():
        try:
            raw = await generate_structured_json(
                system_instruction=(
                    "Write a concise 2-sentence plain-language summary of this environmental impact "
                    "estimate. Preserve the exact numbers provided and clearly describe them as estimates, "
                    "not scientifically measured results."
                ),
                user_prompt=(
                    f"Items: {total_items}, Total weight kg: {_round2(total_weight)}, "
                    f"CO2e avoided kg: {_round2(total_co2e)}, "
                    f"Landfill diverted kg: {_round2(total_diverted)}, "
                    f"Recoverable materials kg: {_round2(total_recovered)}"
                ),
                response_schema={
                    "type": "object",
                    "properties": {"educational_summary": {"type": "string"}},
                    "required": ["educational_summary"],
                },
                temperature=0.2,
            )
            ai_summary = str(raw.get("educational_summary", "")).strip()
            if ai_summary:
                summary = ai_summary
                source = "gemini"
        except (GeminiUnavailableError, ValueError, TypeError):
            pass

    return AIImpactEstimateResponse(
        total_items=total_items,
        total_weight_kg=_round2(total_weight),
        estimated_co2e_avoided_kg=_round2(total_co2e),
        estimated_landfill_diverted_kg=_round2(total_diverted),
        estimated_recoverable_materials_kg=_round2(total_recovered),
        calculation_method=calculation_method,
        assumptions=assumptions,
        item_breakdown=breakdowns,
        educational_summary=summary,
        is_scientifically_measured=False,
        disclaimer=disclaimer,
        source=source,  # type: ignore[arg-type]
    )
