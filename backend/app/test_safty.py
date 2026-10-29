from safty_file import check_safety


def test_detected_ppe_violations():
    detections = [
        {"class_name": "Person", "confidence": 0.91},
        {"class_name": "no_helmet", "confidence": 0.87},
        {"class_name": "no_gloves", "confidence": 0.78},
    ]

    result = check_safety(detections)

    assert result["violation_counts"]["no_helmet"] == 1
    assert result["violation_counts"]["no_gloves"] == 1
    assert result["risk_level"] == "Review"
    assert "Missing helmet" in result["safety_summary"]


def test_no_recorded_violations():
    detections = [
        {"class_name": "Person", "confidence": 0.90},
        {"class_name": "helmet", "confidence": 0.85},
    ]

    result = check_safety(detections)

    assert result["violation_counts"] == {}
    assert result["risk_level"] == "No violation labels recorded"
    assert "does not confirm" in result["safety_summary"]


if __name__ == "__main__":
    test_detected_ppe_violations()
    test_no_recorded_violations()
    print("All safety workflow tests passed!")