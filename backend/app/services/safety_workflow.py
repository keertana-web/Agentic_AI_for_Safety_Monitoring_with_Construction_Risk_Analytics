
from typing import TypedDict, Any
from collections import Counter

from langgraph.graph import StateGraph, END


# --------------------------------------------------
# 1. SAFETY STATE
# --------------------------------------------------

class SafetyState(TypedDict, total=False):
    detections: list[Any]
    violation_counts: dict[str, int]
    safety_status: str
    risk_level: str
    safety_summary: str


# --------------------------------------------------
# 2. SUPPORTED PPE VIOLATIONS
# --------------------------------------------------

PPE_VIOLATIONS = {
    "no_helmet": "Missing helmet",
    "no_goggle": "Missing safety goggles",
    "no_gloves": "Missing gloves",
    "no_boots": "Missing safety boots",
}

PPE_SEVERITY = {
    "no_helmet": 40,
    "no_goggle": 20,
    "no_gloves": 15,
    "no_boots": 25,
}


# --------------------------------------------------
# 3. EXTRACT DETECTION LABEL
# --------------------------------------------------

def get_detection_label(detection: Any) -> str:

    if isinstance(detection, str):
        return detection.strip().lower()

    if isinstance(detection, dict):
        for key in ("class_name", "class", "label", "name"):
            value = detection.get(key)

            if isinstance(value, str):
                return value.strip().lower()

    return ""


# --------------------------------------------------
# 4. CALCULATE ALERT RISK
# --------------------------------------------------

def calculate_alert_risk(
    label: str,
    confidence: float | None,
) -> dict:

    if label not in PPE_SEVERITY or confidence is None:
        return {
            "risk_score": None,
            "risk_level": "Review",
        }

    confidence = float(confidence)

    if confidence > 1:
        confidence /= 100

    confidence = max(0.0, min(confidence, 1.0))

    score = round(PPE_SEVERITY[label] * confidence, 2)

    if score >= 20:
        risk_level = "High"
    elif score >= 10:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    return {
        "risk_score": score,
        "risk_level": risk_level,
    }


# --------------------------------------------------
# 5. ANALYZE SAFETY
# --------------------------------------------------

def analyze_safety(state: SafetyState) -> dict:

    detections = state.get("detections", [])
    counts = Counter()

    for detection in detections:
        label = get_detection_label(detection)

        if label in PPE_VIOLATIONS:
            counts[label] += 1

    return {
        "violation_counts": dict(counts)
    }


# --------------------------------------------------
# 6. ASSESS SAFETY
# --------------------------------------------------

def assess_risk(state: SafetyState) -> dict:

    counts = state.get("violation_counts", {})
    total_violations = sum(counts.values())

    if total_violations > 0:

        safety_status = "Unsafe"

        if total_violations >= 3:
            risk_level = "High"
        else:
            risk_level = "Medium"

    else:

        safety_status = "Review"
        risk_level = "Review"

    return {
        "safety_status": safety_status,
        "risk_level": risk_level
    }


# --------------------------------------------------
# 7. CREATE SAFETY SUMMARY
# --------------------------------------------------

def create_safety_summary(state: SafetyState) -> dict:

    counts = state.get("violation_counts", {})
    safety_status = state.get("safety_status", "Review")
    risk_level = state.get("risk_level", "Review")

    if safety_status == "Unsafe":

        details = [
            f"{PPE_VIOLATIONS[label]}: {count}"
            for label, count in counts.items()
        ]

        summary = (
            "UNSAFE: PPE violation detected. "
            + "; ".join(details)
            + ". Immediate manual verification is required."
        )

    else:

        summary = (
            "REVIEW: No supported PPE violations were detected. "
            "This does not confirm that the site is safe. "
            "Manual verification is required."
        )

    return {
        "safety_summary": summary
    }


# --------------------------------------------------
# 8. BUILD LANGGRAPH WORKFLOW
# --------------------------------------------------

workflow = StateGraph(SafetyState)

workflow.add_node("analyze_safety", analyze_safety)
workflow.add_node("assess_risk", assess_risk)
workflow.add_node("create_summary", create_safety_summary)

workflow.set_entry_point("analyze_safety")

workflow.add_edge("analyze_safety", "assess_risk")
workflow.add_edge("assess_risk", "create_summary")
workflow.add_edge("create_summary", END)

safety_graph = workflow.compile()


# --------------------------------------------------
# 9. MAIN FUNCTION
# --------------------------------------------------

def check_safety(detections: list[Any]) -> dict:

    if not isinstance(detections, list):
        raise TypeError("detections must be a list")

    result = safety_graph.invoke({
        "detections": detections
    })

    return result
