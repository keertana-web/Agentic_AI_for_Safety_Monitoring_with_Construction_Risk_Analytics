
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.services.safety_workflow import check_safety
from app.services.ppe_detector import detector
from app.services.inspection_store import (
    save_inspection,
    save_safety_event,
    get_zones,
    get_zone_by_id,
)


router = APIRouter(prefix="/api/detection", tags=["Detection"])

ALLOWED_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}

MAX_FILE_SIZE = 10 * 1024 * 1024

PPE_VIOLATIONS = {
    "no_helmet",
    "no_goggle",
    "no_gloves",
    "no_boots",
}


def normalize_class_name(value):
    """Normalize detector class names for comparison."""
    return (
        str(value or "")
        .strip()
        .lower()
        .replace("-", "_")
        .replace(" ", "_")
    )


@router.get("/zones")
def list_zones():
    """Return available construction zones."""
    try:
        zones = get_zones()
        return {"zones": zones}

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to load construction zones: {str(exc)}",
        )


@router.post("/ppe")
async def detect_ppe(
    file: UploadFile = File(...),
    zone_id: int = Form(...),
):
    """Detect PPE violations and save an inspection."""

    # Validate construction zone.
    try:
        zone = get_zone_by_id(zone_id)

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve construction zone: {str(exc)}",
        )

    if not zone:
        raise HTTPException(
            status_code=404,
            detail="Selected construction zone was not found.",
        )

    # Validate uploaded image type.
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG, and WebP images are supported.",
        )

    # Read and validate uploaded image.
    contents = await file.read()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty.",
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 10 MB.",
        )

    original_filename = Path(
        file.filename or "inspection.jpg"
    ).name

    suffix = Path(original_filename).suffix.lower()

    if suffix not in {".jpg", ".jpeg", ".png", ".webp"}:
        suffix = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp",
        }.get(file.content_type, ".jpg")

    temp_path = None

    try:
        # Create temporary image for the detector.
        with NamedTemporaryFile(
            suffix=suffix,
            delete=False,
        ) as temp_file:
            temp_file.write(contents)
            temp_path = Path(temp_file.name)

        # Run PPE detection.
        detection_result = detector.detect(str(temp_path))

        if not isinstance(detection_result, dict):
            raise HTTPException(
                status_code=500,
                detail="PPE detector returned an invalid response.",
            )

        detections = detection_result.get("detections", [])

        if not isinstance(detections, list):
            raise HTTPException(
                status_code=500,
                detail="PPE detector returned an invalid detections list.",
            )

        # Calculate safety assessment.
        safety_result = check_safety(detections)

        if not isinstance(safety_result, dict):
            raise HTTPException(
                status_code=500,
                detail="Safety assessment returned an invalid response.",
            )

        violation_counts = safety_result.get(
            "violation_counts",
            {},
        )

        if not isinstance(violation_counts, dict):
            violation_counts = {}

        safety_status = safety_result.get(
            "safety_status",
            "Review",
        )

        risk_level = safety_result.get(
            "risk_level",
            "Review",
        )

        safety_summary = safety_result.get(
            "summary",
            safety_result.get(
                "safety_summary",
                "Manual safety verification is recommended.",
            ),
        )

        risk_score = safety_result.get("risk_score")

        # Save inspection in the database.
        inspection_id = save_inspection(
            image_filename=original_filename,
            detections=detections,
            zone_id=zone_id,
        )

        if isinstance(inspection_id, dict):
            inspection_id = inspection_id.get("id")

        if inspection_id is None:
            raise HTTPException(
                status_code=500,
                detail="Inspection could not be saved.",
            )

        # Save individual PPE violation events.
        for violation in PPE_VIOLATIONS:

            matching_detections = [
                detection
                for detection in detections
                if isinstance(detection, dict)
                and normalize_class_name(
                    detection.get("class_name")
                ) == violation
            ]

            count = int(
                violation_counts.get(
                    violation,
                    len(matching_detections),
                ) or 0
            )

            for index in range(count):

                confidence = None

                if index < len(matching_detections):
                    confidence = matching_detections[index].get(
                        "confidence"
                    )

                save_safety_event(
                    inspection_id=inspection_id,
                    violation_type=violation,
                    confidence=confidence,
                    risk_level=risk_level,
                    risk_score=risk_score,
                    status="Pending",
                )

        # Return results to the frontend.
        return {
            "inspection_id": inspection_id,
            "zone_id": zone_id,
            "zone_name": (
                zone.get("name")
                if isinstance(zone, dict)
                else getattr(zone, "name", None)
            ),
            "model": detection_result.get(
                "model",
                "buildsure-ppe",
            ),
            "detections": detections,
            "detection_count": len(detections),
            "count": len(detections),
            "safety_status": safety_status,
            "risk_level": risk_level,
            "violation_counts": violation_counts,
            "safety_summary": safety_summary,
        }

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"PPE inspection failed: {str(exc)}",
        )

    finally:
        # Remove temporary image.
        if temp_path and temp_path.exists():
            temp_path.unlink(missing_ok=True)
