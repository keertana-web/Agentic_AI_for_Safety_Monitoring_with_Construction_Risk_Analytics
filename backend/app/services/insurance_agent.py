
# from app.services.inspection_store import (
#     get_recent_inspections,
#     get_recent_safety_events,
#     get_policy_checklist_for_inspection,
#     get_regulatory_checks,
# )


# # --------------------------------------------------
# # Insurance Assessment Configuration
# # --------------------------------------------------

# PPE_VIOLATIONS = {
#     "no_helmet": "Missing safety helmet",
#     "no_goggle": "Missing protective goggles",
#     "no_gloves": "Missing protective gloves",
#     "no_boots": "Missing safety boots",
#     "no_vest": "Missing safety vest",
# }

# CHECKLIST_LABELS = {
#     "safety_helmet": "Safety helmet",
#     "helmet": "Safety helmet",
#     "protective_goggles": "Protective goggles",
#     "goggles": "Protective goggles",
#     "safety_boots": "Safety boots",
#     "boots": "Safety boots",
#     "protective_gloves": "Protective gloves",
#     "gloves": "Protective gloves",
#     "safety_vest": "Safety vest",
#     "vest": "Safety vest",
# }


# def normalize_name(value):
#     """Normalize a detection or checklist label."""

#     return (
#         str(value or "")
#         .strip()
#         .lower()
#         .replace(" ", "_")
#         .replace("-", "_")
#     )


# def get_severity(risk_score):
#     """Convert the assessment score into a severity category."""

#     if risk_score >= 75:
#         return "Critical"
#     elif risk_score >= 50:
#         return "High"
#     elif risk_score >= 20:
#         return "Moderate"
#     return "Low"


# def get_recommendations(severity, findings):
#     """Generate recommendations based on recorded findings."""

#     recommendations = []

#     if findings:
#         recommendations.append(
#             "Arrange a qualified safety officer review of the recorded findings."
#         )

#     for finding in findings:
#         recommendations.append(
#             f"Investigate and address: {finding}."
#         )

#     if severity in ("High", "Critical"):
#         recommendations.append(
#             "Prioritize corrective action and document the incident review."
#         )

#     if not findings:
#         recommendations.append(
#             "No supported violations were recorded. "
#             "Complete a manual site safety review before confirming compliance."
#         )

#     recommendations.append(
#         "Retain inspection records and supporting evidence for audit purposes."
#     )

#     return list(dict.fromkeys(recommendations))


# # --------------------------------------------------
# # Main Insurance Agent
# # --------------------------------------------------

# def generate_insurance_assessment(inspection_id: int) -> dict:
#     """
#     Generate a preliminary insurance risk assessment
#     using existing inspection, safety, checklist,
#     and regulatory records.

#     This is a prototype assessment, not an insurer's
#     decision or a verified insurance claim valuation.
#     """

#     # 1. Retrieve inspection
#     inspections = get_recent_inspections(limit=100)

#     inspection = next(
#         (
#             item for item in inspections
#             if item["id"] == inspection_id
#         ),
#         None,
#     )

#     if inspection is None:
#         raise ValueError(
#             f"Inspection {inspection_id} was not found "
#             "in the latest 100 inspection records."
#         )

#     # 2. Retrieve related safety events
#     all_events = get_recent_safety_events(limit=100)

#     safety_events = [
#         event for event in all_events
#         if event["inspection_id"] == inspection_id
#     ]

#     # 3. Retrieve policy checklist
#     checklist = get_policy_checklist_for_inspection(
#         inspection_id
#     )

#     # 4. Retrieve regulatory checks
#     regulatory_checks = get_regulatory_checks(
#         inspection_id=inspection_id,
#         limit=100,
#     )

#     findings = set()
#     sources = set()
#     non_compliant_count = 0
#     verification_count = 0

#     # 5. Analyze PPE detections
#     detections = inspection.get("detections", [])

#     for detection in detections:
#         if not isinstance(detection, dict):
#             continue

#         class_name = normalize_name(
#             detection.get("class_name")
#         )

#         if class_name in PPE_VIOLATIONS:
#             findings.add(PPE_VIOLATIONS[class_name])
#             sources.add("PPE detection")

#     # 6. Analyze recorded safety events
#     for event in safety_events:
#         violation = normalize_name(
#             event.get("violation_type")
#         )

#         if violation in PPE_VIOLATIONS:
#             findings.add(PPE_VIOLATIONS[violation])
#         elif violation:
#             findings.add(
#                 str(event.get("violation_type"))
#             )

#         sources.add("Safety event")

#     # 7. Analyze human-reviewed policy checklist
#     if checklist:
#         items = checklist.get("items", {})

#         for item_name, item_data in items.items():
#             if isinstance(item_data, dict):
#                 status = item_data.get("status", "")
#             else:
#                 status = item_data

#             status = str(status).strip().lower()

#             label = CHECKLIST_LABELS.get(
#                 normalize_name(item_name),
#                 str(item_name).replace("_", " ").title(),
#             )

#             if status == "non-compliant":
#                 findings.add(label + " - Non-compliant")
#                 non_compliant_count += 1
#                 sources.add("Human policy checklist")

#             elif status in (
#                 "needs verification",
#                 "not checked",
#             ):
#                 verification_count += 1
#                 sources.add("Human policy checklist")

#     # 8. Analyze regulatory reviews
#     for record in regulatory_checks:
#         status = str(
#             record.get("status", "")
#         ).strip().lower()

#         if status == "non-compliant":
#             findings.add(
#                 f"Regulatory: {record.get('rule_title', 'Unnamed rule')}"
#             )
#             non_compliant_count += 1
#             sources.add("Regulatory review")

#         elif status in (
#             "needs verification",
#             "not checked",
#         ):
#             verification_count += 1
#             sources.add("Regulatory review")

#     # 9. Calculate an explainable prototype risk score
#     violation_count = len(findings)

#     risk_score = min(
#         100,
#         (violation_count * 20)
#         + (non_compliant_count * 15)
#         + (verification_count * 5),
#     )

#     # Existing safety-event risk levels can raise the score.
#     for event in safety_events:
#         event_risk = str(
#             event.get("risk_level", "")
#         ).strip().lower()

#         if event_risk == "critical":
#             risk_score = max(risk_score, 75)
#         elif event_risk == "high":
#             risk_score = max(risk_score, 50)

#     severity = get_severity(risk_score)

#     # 10. Determine preliminary exposure category
#     exposure_categories = {
#         "Low": "Low recorded exposure indicators",
#         "Moderate": "Moderate recorded exposure indicators",
#         "High": "High recorded exposure indicators",
#         "Critical": "Critical recorded exposure indicators",
#     }

#     exposure = {
#         "category": exposure_categories[severity],
#         "estimated_amount": None,
#         "currency": "INR",
#         "basis": (
#             "A monetary estimate cannot be calculated from "
#             "the available inspection records. Injury costs, "
#             "property damage, and downtime information are "
#             "not currently recorded."
#         ),
#     }

#     # 11. Generate recommendations
#     recommendations = get_recommendations(
#         severity,
#         sorted(findings),
#     )

#     # 12. Generate incident summary
#     if findings:
#         incident_summary = (
#             f"Inspection #{inspection_id} contains "
#             f"{violation_count} distinct recorded finding(s). "
#             f"The preliminary assessment is {severity}."
#         )
#     else:
#         incident_summary = (
#             f"Inspection #{inspection_id} has no supported "
#             "violations recorded in the retrieved data. "
#             "This does not establish that the site is safe."
#         )

#     # 13. Return assessment
#     return {
#         "inspection_id": inspection_id,
#         "zone_name": inspection.get("zone_name"),
#         "inspection_date": inspection.get("created_at"),
#         "image_filename": inspection.get("image_filename"),
#         "detection_count": inspection.get("detection_count"),

#         "assessment_type": "Preliminary Insurance Risk Assessment",

#         "severity": severity,
#         "risk_score": risk_score,

#         "findings": sorted(findings),
#         "finding_count": violation_count,

#         "non_compliant_count": non_compliant_count,
#         "verification_count": verification_count,

#         "data_sources": sorted(sources),

#         "exposure": exposure,

#         "incident_summary": incident_summary,

#         "recommendations": recommendations,

#         "safety_event_count": len(safety_events),
#         "regulatory_review_count": len(regulatory_checks),
#         "checklist_reviewed": checklist is not None,

#         "limitations": [
#             "This is an automated prototype assessment.",
#             "PPE detections require human verification.",
#             "Missing safety vest detection is not supported "
#             "by the current PPE model.",
#             "No actual insurance claim amount is calculated.",
#             "This assessment does not replace a qualified "
#             "safety or insurance professional.",
#         ],
#     }



from app.services.inspection_store import (
    get_recent_inspections,
    get_recent_safety_events,
    get_policy_checklist_for_inspection,
    get_regulatory_checks,
)


# --------------------------------------------------
# Insurance Assessment Configuration
# --------------------------------------------------

PPE_VIOLATIONS = {
    "no_helmet": "Missing safety helmet",
    "no_goggle": "Missing protective goggles",
    "no_gloves": "Missing protective gloves",
    "no_boots": "Missing safety boots",
    "no_vest": "Missing safety vest",
}

CHECKLIST_LABELS = {
    "safety_helmet": "Safety helmet",
    "helmet": "Safety helmet",
    "no_helmet": "Safety helmet",
    "protective_goggles": "Protective goggles",
    "goggles": "Protective goggles",
    "no_goggle": "Protective goggles",
    "safety_boots": "Safety boots",
    "boots": "Safety boots",
    "no_boots": "Safety boots",
    "protective_gloves": "Protective gloves",
    "gloves": "Protective gloves",
    "no_gloves": "Protective gloves",
    "safety_vest": "Safety vest",
    "vest": "Safety vest",
    "no_vest": "Safety vest",
}

# Illustrative INR assumptions.
# Replace these values with approved project cost data
# when actual financial information becomes available.

PPE_COST_ASSUMPTIONS = {
    "no_helmet": 15000,
    "no_goggle": 5000,
    "no_gloves": 4000,
    "no_boots": 8000,
    "no_vest": 6000,
}

REGULATORY_FINDING_ALLOWANCE = 10000
OTHER_FINDING_ALLOWANCE = 3000


def normalize_name(value):
    """Normalize a detection or checklist label."""

    return (
        str(value or "")
        .strip()
        .lower()
        .replace(" ", "_")
        .replace("-", "_")
    )


def get_severity(risk_score):
    """Convert the assessment score into a severity category."""

    if risk_score >= 75:
        return "Critical"
    elif risk_score >= 50:
        return "High"
    elif risk_score >= 20:
        return "Moderate"
    return "Low"


def get_recommendations(severity, findings):
    """Generate recommendations based on recorded findings."""

    recommendations = []

    if findings:
        recommendations.append(
            "Arrange a qualified safety officer review of the recorded findings."
        )

    for finding in findings:
        recommendations.append(
            f"Investigate and address: {finding}."
        )

    if severity in ("High", "Critical"):
        recommendations.append(
            "Prioritize corrective action and document the incident review."
        )

    if not findings:
        recommendations.append(
            "No supported violations were recorded. "
            "Complete a manual site safety review before confirming compliance."
        )

    recommendations.append(
        "Retain inspection records and supporting evidence for audit purposes."
    )

    return list(dict.fromkeys(recommendations))


# --------------------------------------------------
# Financial Exposure Calculator
# --------------------------------------------------

def calculate_financial_exposure(
    ppe_finding_keys,
    regulatory_finding_keys,
    other_finding_keys,
):
    """
    Calculate an illustrative financial exposure allowance in INR.

    Each distinct finding is counted once, even when it appears
    in multiple data sources.

    These are configurable prototype assumptions, not actual
    insurance claim amounts, premiums, or actuarial valuations.
    """

    breakdown = []
    total_amount = 0

    # PPE findings
    for key in sorted(ppe_finding_keys):
        amount = PPE_COST_ASSUMPTIONS.get(key, 0)

        if amount > 0:
            breakdown.append({
                "category": PPE_VIOLATIONS.get(key, key),
                "type": "PPE non-compliance",
                "estimated_amount": amount,
            })
            total_amount += amount

    # Regulatory findings
    for rule in sorted(regulatory_finding_keys):
        amount = REGULATORY_FINDING_ALLOWANCE

        breakdown.append({
            "category": rule,
            "type": "Regulatory non-compliance",
            "estimated_amount": amount,
        })
        total_amount += amount

    # Other recorded findings
    for finding in sorted(other_finding_keys):
        amount = OTHER_FINDING_ALLOWANCE

        breakdown.append({
            "category": finding,
            "type": "Other recorded finding",
            "estimated_amount": amount,
        })
        total_amount += amount

    return {
        "category": "Indicative financial exposure allowance",
        "estimated_amount": total_amount,
        "currency": "INR",
        "currency_symbol": "₹",
        "breakdown": breakdown,
        "assumptions": {
            "ppe_costs": PPE_COST_ASSUMPTIONS,
            "regulatory_finding_allowance": REGULATORY_FINDING_ALLOWANCE,
            "other_finding_allowance": OTHER_FINDING_ALLOWANCE,
        },
        "basis": (
            "The estimate uses configurable illustrative cost "
            "allowances for distinct recorded PPE and regulatory "
            "findings. Duplicate findings across data sources "
            "are counted only once. Actual injury costs, property "
            "damage, downtime, policy terms, and verified claim "
            "data are not included."
        ),
        "is_actual_claim": False,
        "is_actual_premium": False,
    }


# --------------------------------------------------
# Main Insurance Agent
# --------------------------------------------------

def generate_insurance_assessment(inspection_id: int) -> dict:
    """
    Generate a preliminary insurance risk assessment
    using inspection, safety, checklist and regulatory records.

    Also calculates an illustrative financial exposure
    allowance in Indian rupees.
    """

    # 1. Retrieve inspection
    inspections = get_recent_inspections(limit=100)

    inspection = next(
        (
            item for item in inspections
            if item["id"] == inspection_id
        ),
        None,
    )

    if inspection is None:
        raise ValueError(
            f"Inspection {inspection_id} was not found "
            "in the latest 100 inspection records."
        )

    # 2. Retrieve related safety events
    all_events = get_recent_safety_events(limit=100)

    safety_events = [
        event for event in all_events
        if event["inspection_id"] == inspection_id
    ]

    # 3. Retrieve policy checklist
    checklist = get_policy_checklist_for_inspection(
        inspection_id
    )

    # 4. Retrieve regulatory checks
    regulatory_checks = get_regulatory_checks(
        inspection_id=inspection_id,
        limit=100,
    )

    findings = set()
    sources = set()

    ppe_finding_keys = set()
    regulatory_finding_keys = set()
    other_finding_keys = set()

    non_compliant_count = 0
    verification_count = 0

    # 5. Analyze PPE detections
    detections = inspection.get("detections", [])

    for detection in detections:
        if not isinstance(detection, dict):
            continue

        class_name = normalize_name(
            detection.get("class_name")
        )

        if class_name in PPE_VIOLATIONS:
            findings.add(PPE_VIOLATIONS[class_name])
            ppe_finding_keys.add(class_name)
            sources.add("PPE detection")

    # 6. Analyze recorded safety events
    for event in safety_events:
        violation = normalize_name(
            event.get("violation_type")
        )

        if violation in PPE_VIOLATIONS:
            findings.add(PPE_VIOLATIONS[violation])
            ppe_finding_keys.add(violation)

        elif violation:
            original_label = str(
                event.get("violation_type")
            )

            findings.add(original_label)
            other_finding_keys.add(original_label)

        sources.add("Safety event")

    # 7. Analyze human-reviewed policy checklist
    if checklist:
        items = checklist.get("items", {})

        for item_name, item_data in items.items():
            if isinstance(item_data, dict):
                status = item_data.get("status", "")
            else:
                status = item_data

            status = str(status).strip().lower()

            normalized_item = normalize_name(item_name)

            label = CHECKLIST_LABELS.get(
                normalized_item,
                str(item_name).replace("_", " ").title(),
            )

            if status == "non-compliant":
                findings.add(label + " - Non-compliant")
                non_compliant_count += 1
                sources.add("Human policy checklist")

                # Count the same PPE issue only once.
                matching_key = normalized_item

                if matching_key not in PPE_COST_ASSUMPTIONS:
                    matching_key = next(
                        (
                            key for key, value in PPE_VIOLATIONS.items()
                            if value.lower() == label.lower()
                        ),
                        None,
                    )

                if matching_key:
                    ppe_finding_keys.add(matching_key)

            elif status in (
                "needs verification",
                "not checked",
            ):
                verification_count += 1
                sources.add("Human policy checklist")

    # 8. Analyze regulatory reviews
    for record in regulatory_checks:
        status = str(
            record.get("status", "")
        ).strip().lower()

        rule_title = str(
            record.get("rule_title", "Unnamed rule")
        )

        rule_code = str(
            record.get("rule_code", "")
        )

        rule_key = rule_code or rule_title

        if status == "non-compliant":
            findings.add(f"Regulatory: {rule_title}")
            regulatory_finding_keys.add(rule_key)
            non_compliant_count += 1
            sources.add("Regulatory review")

        elif status in (
            "needs verification",
            "not checked",
        ):
            verification_count += 1
            sources.add("Regulatory review")

    # 9. Calculate an explainable prototype risk score
    violation_count = len(findings)

    risk_score = min(
        100,
        (violation_count * 20)
        + (non_compliant_count * 15)
        + (verification_count * 5),
    )

    # Existing safety-event risk levels can raise the score.
    for event in safety_events:
        event_risk = str(
            event.get("risk_level", "")
        ).strip().lower()

        if event_risk == "critical":
            risk_score = max(risk_score, 75)

        elif event_risk == "high":
            risk_score = max(risk_score, 50)

    severity = get_severity(risk_score)

    # 10. Calculate estimated financial exposure
    exposure = calculate_financial_exposure(
        ppe_finding_keys=ppe_finding_keys,
        regulatory_finding_keys=regulatory_finding_keys,
        other_finding_keys=other_finding_keys,
    )

    # 11. Generate recommendations
    recommendations = get_recommendations(
        severity,
        sorted(findings),
    )

    # 12. Generate incident summary
    if findings:
        incident_summary = (
            f"Inspection #{inspection_id} contains "
            f"{violation_count} distinct recorded finding(s). "
            f"The preliminary assessment is {severity}."
        )
    else:
        incident_summary = (
            f"Inspection #{inspection_id} has no supported "
            "violations recorded in the retrieved data. "
            "This does not establish that the site is safe."
        )

    # 13. Return assessment
    return {
        "inspection_id": inspection_id,
        "zone_name": inspection.get("zone_name"),
        "inspection_date": inspection.get("created_at"),
        "image_filename": inspection.get("image_filename"),
        "detection_count": inspection.get("detection_count"),

        "assessment_type": "Preliminary Insurance Risk Assessment",

        "severity": severity,
        "risk_score": risk_score,

        "findings": sorted(findings),
        "finding_count": violation_count,

        "non_compliant_count": non_compliant_count,
        "verification_count": verification_count,

        "data_sources": sorted(sources),

        "exposure": exposure,

        "incident_summary": incident_summary,

        "recommendations": recommendations,

        "safety_event_count": len(safety_events),
        "regulatory_review_count": len(regulatory_checks),
        "checklist_reviewed": checklist is not None,

        "limitations": [
            "This is an automated prototype assessment.",
            "PPE detections require human verification.",
            "Missing safety vest detection is not supported "
            "by the current PPE model.",
            "Financial exposure uses illustrative configurable "
            "cost assumptions, not verified loss data.",
            "The estimate is not an insurance premium, claim, "
            "or insurer-approved valuation.",
            "This assessment does not replace a qualified "
            "safety or insurance professional.",
        ],
    }

