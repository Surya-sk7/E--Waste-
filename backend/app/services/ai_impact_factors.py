"""Documented and configurable environmental impact factors per e-waste category."""

from dataclasses import dataclass
from decimal import Decimal
import json
import logging
from typing import Dict

from app.core.config import settings

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class CategoryImpactFactor:
    """Planning factors used to estimate recycling benefits per category."""

    default_unit_weight_kg: Decimal
    co2e_avoided_per_kg: Decimal
    landfill_diversion_ratio: Decimal
    recoverable_material_ratio: Decimal
    note: str


# Default illustrative planning factors per category (can be overridden via IMPACT_CATEGORY_FACTOR_OVERRIDES)
DEFAULT_IMPACT_FACTORS: Dict[str, CategoryImpactFactor] = {
    "mobile phones": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("0.18"),
        co2e_avoided_per_kg=Decimal("18.0"),
        landfill_diversion_ratio=Decimal("0.90"),
        recoverable_material_ratio=Decimal("0.75"),
        note="Illustrative compact-electronics planning factor assuming battery & metal recovery.",
    ),
    "laptops": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("1.80"),
        co2e_avoided_per_kg=Decimal("14.5"),
        landfill_diversion_ratio=Decimal("0.88"),
        recoverable_material_ratio=Decimal("0.78"),
        note="Illustrative notebook planning factor accounting for aluminum, copper, and PCB recovery.",
    ),
    "computers": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("7.50"),
        co2e_avoided_per_kg=Decimal("11.0"),
        landfill_diversion_ratio=Decimal("0.90"),
        recoverable_material_ratio=Decimal("0.82"),
        note="Illustrative desktop/workstation planning factor for steel chassis and logic boards.",
    ),
    "batteries": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("0.45"),
        co2e_avoided_per_kg=Decimal("8.5"),
        landfill_diversion_ratio=Decimal("0.85"),
        recoverable_material_ratio=Decimal("0.65"),
        note="Illustrative battery recovery factor emphasizing hazardous-leakage prevention.",
    ),
    "televisions": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("12.00"),
        co2e_avoided_per_kg=Decimal("7.5"),
        landfill_diversion_ratio=Decimal("0.82"),
        recoverable_material_ratio=Decimal("0.70"),
        note="Illustrative display panel recovery factor assuming glass/metal separation.",
    ),
    "printers": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("6.50"),
        co2e_avoided_per_kg=Decimal("6.0"),
        landfill_diversion_ratio=Decimal("0.80"),
        recoverable_material_ratio=Decimal("0.68"),
        note="Illustrative imaging-equipment planning factor for plastics, motors, and boards.",
    ),
    "refrigerators": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("45.00"),
        co2e_avoided_per_kg=Decimal("5.5"),
        landfill_diversion_ratio=Decimal("0.88"),
        recoverable_material_ratio=Decimal("0.80"),
        note="Illustrative cooling-appliance planning factor assuming authorized metal recovery.",
    ),
    "electronic accessories": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("0.30"),
        co2e_avoided_per_kg=Decimal("5.0"),
        landfill_diversion_ratio=Decimal("0.82"),
        recoverable_material_ratio=Decimal("0.65"),
        note="Illustrative cables/chargers/peripherals planning factor for copper & polymer sorting.",
    ),
    "circuit boards": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("0.50"),
        co2e_avoided_per_kg=Decimal("22.0"),
        landfill_diversion_ratio=Decimal("0.92"),
        recoverable_material_ratio=Decimal("0.85"),
        note="Illustrative PCB planning factor reflecting concentrated precious/base metal content.",
    ),
    "other electronic waste": CategoryImpactFactor(
        default_unit_weight_kg=Decimal("2.00"),
        co2e_avoided_per_kg=Decimal("6.5"),
        landfill_diversion_ratio=Decimal(str(settings.IMPACT_DEFAULT_DIVERSION_RATE)),
        recoverable_material_ratio=Decimal("0.68"),
        note="Fallback mixed e-waste planning factor when exact device category differs.",
    ),
}


def get_impact_factor(category_name: str) -> CategoryImpactFactor:
    """Resolve configurable impact factor for a category with optional JSON env overrides."""
    normalized = category_name.strip().lower()
    factors = dict(DEFAULT_IMPACT_FACTORS)

    raw_overrides = (settings.IMPACT_CATEGORY_FACTOR_OVERRIDES or "").strip()
    if raw_overrides:
        try:
            parsed = json.loads(raw_overrides)
            if isinstance(parsed, dict):
                for key, cfg in parsed.items():
                    if isinstance(cfg, dict):
                        base = factors.get(
                            key.strip().lower(),
                            DEFAULT_IMPACT_FACTORS["other electronic waste"],
                        )
                        factors[key.strip().lower()] = CategoryImpactFactor(
                            default_unit_weight_kg=Decimal(
                                str(cfg.get("default_unit_weight_kg", base.default_unit_weight_kg))
                            ),
                            co2e_avoided_per_kg=Decimal(
                                str(cfg.get("co2e_avoided_per_kg", base.co2e_avoided_per_kg))
                            ),
                            landfill_diversion_ratio=Decimal(
                                str(
                                    cfg.get(
                                        "landfill_diversion_ratio",
                                        base.landfill_diversion_ratio,
                                    )
                                )
                            ),
                            recoverable_material_ratio=Decimal(
                                str(
                                    cfg.get(
                                        "recoverable_material_ratio",
                                        base.recoverable_material_ratio,
                                    )
                                )
                            ),
                            note=str(cfg.get("note", base.note)),
                        )
        except (ValueError, TypeError) as exc:
            logger.warning("Ignoring malformed IMPACT_CATEGORY_FACTOR_OVERRIDES: %s", exc)

    if normalized in factors:
        return factors[normalized]
    for known_key, factor in factors.items():
        if known_key in normalized or normalized in known_key:
            return factor
    return factors["other electronic waste"]
