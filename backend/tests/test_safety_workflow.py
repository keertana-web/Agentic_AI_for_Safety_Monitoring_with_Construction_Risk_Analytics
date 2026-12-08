
from app.services.safety_workflow import check_safety

def test_no_helmet_violation():
    result = check_safety([
        {"class_name": "no_helmet", "confidence": 0.95}
    ])

    assert result["violation_counts"]["no_helmet"] == 1
    assert result["safety_status"] == "Unsafe"

def test_multiple_violations():
    result = check_safety([
        {"class_name": "no_helmet"},
        {"class_name": "no_gloves"},
        {"class_name": "no_boots"}
    ])

    assert sum(result["violation_counts"].values()) == 3
    assert result["risk_level"] == "High"

def test_person_only_returns_review():
    result = check_safety([
        {"class_name": "Person"}
    ])

    assert result["violation_counts"] == {}
    assert result["safety_status"] == "Review"

def test_empty_detections_returns_review():
    result = check_safety([])

    assert result["violation_counts"] == {}
    assert result["safety_status"] == "Review"

def test_no_goggle_violation():
    result = check_safety([
        {"class_name": "no_goggle"}
    ])

    assert result["violation_counts"]["no_goggle"] == 1
    assert result["safety_status"] == "Unsafe"