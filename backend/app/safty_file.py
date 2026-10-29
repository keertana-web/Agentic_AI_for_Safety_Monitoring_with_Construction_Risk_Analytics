# need to write the function  for this file
# and test the construction image after fix the image
# pathlib from path 

# test_saftey.py

from typing import TypedDict, Any
from collections import Counter

from langgraph.graph import StateGraph, END


# State passed between LangGraph nodes
class SafetyState(TypedDict, total=False):
    detections: list[Any]
    violation_counts: dict[str, int]
    risk_level: str
    safety_summary: str


# PPE violation labels supported by the current workflow
PPE_VIOLATIONS = {
    "no_helmet": "Missing helmet",
    "no_goggle": "Missing safety goggles",
    "no_gloves": "Missing gloves",
    "no_boots": "Missing safety boots",
}


def get_detection_label(detection: Any) -> str:
    """Extract a detection label from a string or dictionary."""
    if isinstance(detection, str):
        return detection.strip().lower()

    if isinstance(detection, dict):
        for key in ("class_name", "class", "label", "name"):
            value = detection.get(key)
            if isinstance(value, str):
                return value.strip().lower()

    return ""


def analyze_safety(state: SafetyState) -> dict:
    """Count recorded PPE violation labels."""
    detections = state.get("detections", [])
    counts = Counter()

    for detection in detections:
        label = get_detection_label(detection)

        if label in PPE_VIOLATIONS:
            counts[label] += 1

    return {"violation_counts": dict(counts)}


def assess_risk(state: SafetyState) -> dict:
    """Assign a preliminary review priority from recorded violations."""
    counts = state.get("violation_counts", {})
    total_violations = sum(counts.values())

    if total_violations >= 3:
        risk_level = "High"
    elif total_violations >= 1:
        risk_level = "Review"
    else:
        risk_level = "No violation labels recorded"

    return {"risk_level": risk_level}


def create_safety_summary(state: SafetyState) -> dict:
    """Create a readable summary for the inspection."""
    counts = state.get("violation_counts", {})
    risk_level = state.get("risk_level", "Unknown")

    if not counts:
        summary = (
            "No supported PPE violation labels were recorded. "
            "This does not confirm that the site is safe."
        )
    else:
        details = [
            f"{PPE_VIOLATIONS[label]}: {count}"
            for label, count in counts.items()
        ]

        summary = (
            f"Review priority: {risk_level}. "
            + "; ".join(details)
            + ". Please verify the detections manually."
        )

    return {"safety_summary": summary}


# Build the LangGraph workflow
workflow = StateGraph(SafetyState)

workflow.add_node("analyze_safety", analyze_safety)
workflow.add_node("assess_risk", assess_risk)
workflow.add_node("create_summary", create_safety_summary)

workflow.set_entry_point("analyze_safety")
workflow.add_edge("analyze_safety", "assess_risk")
workflow.add_edge("assess_risk", "create_summary")
workflow.add_edge("create_summary", END)

safety_graph = workflow.compile()


def check_safety(detections: list[Any]) -> dict:
    """Run the complete safety-check workflow."""
    return safety_graph.invoke({"detections": detections})