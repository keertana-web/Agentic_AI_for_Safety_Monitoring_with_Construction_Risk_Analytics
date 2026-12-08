
import uuid
from pathlib import Path

from fastapi import (
    FastAPI,
    HTTPException,
    Query,
    UploadFile,
    File,
    Form,
    Depends,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.services.insurance_agent import generate_insurance_assessment

from app.routes.auth import (
    router as auth_router,
    get_current_user,
)

from app.services.inspection_store import (
    initialize_database,
    get_recent_inspections,
    get_inspection_statistics,
    get_recent_safety_events,
    update_safety_event_status,
    save_policy_checklist,
    get_policy_checklists,
    get_policy_checklist_for_inspection,
    save_regulatory_check,
    get_regulatory_checks,
    save_insurance_assessment,
    get_insurance_assessments,
    save_insurance_evidence,
    get_insurance_evidence,
    get_insurance_evidence_by_id,
)

from app.routes.detection import router as detection_router


# --------------------------------------------------
# Application setup
# --------------------------------------------------

app = FastAPI(
    title="BuildSure AI API",
    description="Construction-site PPE detection API",
    version="0.2.0",
)

initialize_database()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# All detection endpoints require a valid JWT token.
app.include_router(
    detection_router,
    dependencies=[Depends(get_current_user)],
)

# Authentication routes remain available.
# Registration and login are public.
# /api/auth/me has its own authentication dependency.
app.include_router(auth_router)


# --------------------------------------------------
# Insurance Evidence configuration
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

INSURANCE_EVIDENCE_DIR = (
    BASE_DIR / "uploads" / "insurance_evidence"
)

INSURANCE_EVIDENCE_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

MAX_EVIDENCE_SIZE = 10 * 1024 * 1024  # 10 MB

ALLOWED_EVIDENCE_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".pdf": "application/pdf",
}


# --------------------------------------------------
# Policy Checklist configuration
# --------------------------------------------------

POLICY_ITEMS = {
    "no_helmet",
    "no_goggle",
    "no_boots",
    "no_gloves",
    "safety_vest",
}

POLICY_STATUSES = {
    "Compliant",
    "Non-compliant",
    "Needs verification",
    "Not checked",
}


class PolicyChecklistRequest(BaseModel):
    inspection_id: int
    items: dict[str, str]
    reviewer: str | None = None


class RegulatoryCheckRequest(BaseModel):
    inspection_id: int
    framework: str
    rule_code: str
    rule_title: str
    status: str
    reviewer: str | None = None
    notes: str | None = None
    evidence: list[dict] | None = None


# --------------------------------------------------
# General endpoints
# --------------------------------------------------

@app.get("/")
def root():
    return {
        "message": "BuildSure AI API is running",
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "ok"}


# --------------------------------------------------
# Inspection endpoints
# --------------------------------------------------

@app.get("/api/inspections", tags=["Inspections"])
def list_inspections(
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    try:
        records = get_recent_inspections(limit)

        return {
            "count": len(records),
            "inspections": records,
        }

    except Exception as exc:
        print(
            f"Failed to retrieve inspections: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve inspection history.",
        ) from exc


# --------------------------------------------------
# Dashboard statistics
# --------------------------------------------------

@app.get("/api/statistics", tags=["Dashboard"])
def dashboard_statistics(
    current_user: dict = Depends(get_current_user),
):
    try:
        return get_inspection_statistics()

    except Exception as exc:
        print(
            f"Failed to retrieve statistics: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve dashboard statistics.",
        ) from exc


# --------------------------------------------------
# Safety alert endpoints
# --------------------------------------------------

@app.get("/api/safety-alerts", tags=["Safety Alerts"])
def list_safety_alerts(
    limit: int = Query(default=50, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    try:
        alerts = get_recent_safety_events(limit)

        return {
            "count": len(alerts),
            "alerts": alerts,
        }

    except Exception as exc:
        print(
            f"Failed to retrieve safety alerts: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve safety alerts.",
        ) from exc


@app.patch(
    "/api/safety-alerts/{event_id}/status",
    tags=["Safety Alerts"],
)
def update_alert_status(
    event_id: int,
    status: str = Query(...),
    current_user: dict = Depends(get_current_user),
):
    try:
        alert = update_safety_event_status(event_id, status)

        if alert is None:
            raise HTTPException(
                status_code=404,
                detail="Safety alert not found.",
            )

        return {
            "message": "Safety alert status updated successfully.",
            "alert": alert,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except HTTPException:
        raise

    except Exception as exc:
        print(
            f"Failed to update safety alert: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not update safety alert.",
        ) from exc


# --------------------------------------------------
# Policy Checklist - Create or Update
# --------------------------------------------------

@app.post(
    "/api/policy-checklists",
    tags=["Policy Checklist"],
)
def create_policy_checklist(
    request: PolicyChecklistRequest,
    current_user: dict = Depends(get_current_user),
):
    items = request.items

    if set(items.keys()) != POLICY_ITEMS:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Provide exactly the five required policy items.",
                "required_items": sorted(POLICY_ITEMS),
            },
        )

    invalid_statuses = {
        key: value
        for key, value in items.items()
        if value not in POLICY_STATUSES
    }

    if invalid_statuses:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "One or more checklist statuses are invalid.",
                "invalid_statuses": invalid_statuses,
                "allowed_statuses": sorted(POLICY_STATUSES),
            },
        )

    reviewer = request.reviewer.strip() if request.reviewer else None

    if reviewer and len(reviewer) > 100:
        raise HTTPException(
            status_code=400,
            detail="Reviewer name must be 100 characters or fewer.",
        )

    if "Non-compliant" in items.values():
        overall_status = "Non-compliant"

    elif any(
        status != "Compliant"
        for status in items.values()
    ):
        overall_status = "Needs verification"

    else:
        overall_status = "Compliant"

    try:
        result = save_policy_checklist(
            inspection_id=request.inspection_id,
            items=items,
            overall_status=overall_status,
            reviewer=reviewer,
        )

        if result is None:
            raise HTTPException(
                status_code=404,
                detail="Inspection not found.",
            )

        return {
            "message": "Policy checklist saved successfully.",
            "checklist": result,
        }

    except HTTPException:
        raise

    except Exception as exc:
        print(
            f"Failed to save policy checklist: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not save policy checklist.",
        ) from exc


# --------------------------------------------------
# Policy Checklist - Retrieve All
# --------------------------------------------------

@app.get(
    "/api/policy-checklists",
    tags=["Policy Checklist"],
)
def list_policy_checklists(
    limit: int = Query(default=50, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    try:
        records = get_policy_checklists(limit)

        return {
            "count": len(records),
            "checklists": records,
        }

    except Exception as exc:
        print(
            f"Failed to retrieve policy checklists: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve policy checklists.",
        ) from exc


# --------------------------------------------------
# Policy Checklist - Retrieve by Inspection
# --------------------------------------------------

@app.get(
    "/api/policy-checklists/inspection/{inspection_id}",
    tags=["Policy Checklist"],
)
def get_inspection_policy_checklist(
    inspection_id: int,
    current_user: dict = Depends(get_current_user),
):
    try:
        result = get_policy_checklist_for_inspection(
            inspection_id
        )

        if result is None:
            return {
                "checklist": None,
                "inspection_id": inspection_id,
                "message": (
                    "No policy checklist has been saved "
                    "for this inspection yet."
                ),
            }

        return {
            "checklist": result
        }

    except Exception as exc:
        print(
            f"Failed to retrieve policy checklist: "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=500,
            detail="Could not retrieve policy checklist.",
        ) from exc


# --------------------------------------------------
# Regulatory Check API
# --------------------------------------------------

REGULATORY_STATUSES = {
    "Compliant",
    "Non-compliant",
    "Needs verification",
    "Not checked",
}


@app.post("/api/regulatory-checks")
def create_regulatory_check(
    request: RegulatoryCheckRequest,
    current_user: dict = Depends(get_current_user),
):
    if request.status not in REGULATORY_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Invalid regulatory check status.",
        )

    if not request.framework.strip():
        raise HTTPException(
            status_code=400,
            detail="Framework is required.",
        )

    if not request.rule_code.strip():
        raise HTTPException(
            status_code=400,
            detail="Rule code is required.",
        )

    if not request.rule_title.strip():
        raise HTTPException(
            status_code=400,
            detail="Rule title is required.",
        )

    if request.reviewer and len(request.reviewer) > 100:
        raise HTTPException(
            status_code=400,
            detail="Reviewer name cannot exceed 100 characters.",
        )

    result = save_regulatory_check(
        inspection_id=request.inspection_id,
        framework=request.framework.strip(),
        rule_code=request.rule_code.strip(),
        rule_title=request.rule_title.strip(),
        status=request.status,
        reviewer=request.reviewer,
        notes=request.notes,
        evidence=request.evidence,
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Inspection not found.",
        )

    return {
        "message": "Regulatory check saved successfully.",
        "regulatory_check": result,
    }


@app.get("/api/regulatory-checks")
def list_regulatory_checks(
    inspection_id: int | None = None,
    limit: int = 100,
    current_user: dict = Depends(get_current_user),
):
    return get_regulatory_checks(
        inspection_id=inspection_id,
        limit=limit,
    )


@app.get("/api/regulatory-checks/inspection/{inspection_id}")
def list_regulatory_checks_for_inspection(
    inspection_id: int,
    current_user: dict = Depends(get_current_user),
):
    return get_regulatory_checks(
        inspection_id=inspection_id,
    )


# --------------------------------------------------
# Insurance Assessment API
# --------------------------------------------------

@app.post(
    "/api/insurance-assessments/generate/{inspection_id}",
    tags=["Insurance Assessment"],
)
def create_insurance_assessment(
    inspection_id: int,
    current_user: dict = Depends(get_current_user),
):
    try:
        assessment = generate_insurance_assessment(
            inspection_id
        )

        saved_assessment = save_insurance_assessment(
            inspection_id=inspection_id,
            assessment=assessment,
        )

        if saved_assessment is None:
            raise HTTPException(
                status_code=404,
                detail="Inspection not found.",
            )

        return {
            "message": (
                "Insurance assessment generated "
                "and saved successfully."
            ),
            "insurance_assessment": saved_assessment,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        ) from exc

    except HTTPException:
        raise

    except Exception as exc:
        print(
            f"Failed to generate insurance assessment: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not generate insurance assessment.",
        ) from exc


@app.get(
    "/api/insurance-assessments",
    tags=["Insurance Assessment"],
)
def list_insurance_assessments(
    inspection_id: int | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    current_user: dict = Depends(get_current_user),
):
    try:
        records = get_insurance_assessments(
            inspection_id=inspection_id,
            limit=limit,
        )

        return {
            "count": len(records),
            "insurance_assessments": records,
        }

    except Exception as exc:
        print(
            f"Failed to retrieve insurance assessments: "
            f"{type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve insurance assessments.",
        ) from exc


# --------------------------------------------------
# Insurance Evidence - Upload
# --------------------------------------------------

@app.post(
    "/api/insurance-evidence/upload",
    tags=["Insurance Evidence"],
)
async def upload_insurance_evidence(
    inspection_id: int = Form(...),
    assessment_id: int = Form(...),
    category: str = Form(...),
    description: str = Form(""),
    uploaded_by: str = Form(""),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    original_filename = Path(
        file.filename or "uploaded_file"
    ).name

    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EVIDENCE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=(
                "Unsupported file type. "
                "Upload JPG, JPEG, PNG, WEBP, or PDF."
            ),
        )

    expected_content_type = ALLOWED_EVIDENCE_TYPES[extension]

    if file.content_type != expected_content_type:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file type does not match its extension.",
        )

    category = category.strip()
    description = description.strip()
    uploaded_by = uploaded_by.strip()

    if not category:
        raise HTTPException(
            status_code=400,
            detail="Evidence category is required.",
        )

    if len(category) > 100:
        raise HTTPException(
            status_code=400,
            detail="Evidence category cannot exceed 100 characters.",
        )

    if len(description) > 1000:
        raise HTTPException(
            status_code=400,
            detail="Description cannot exceed 1000 characters.",
        )

    if len(uploaded_by) > 100:
        raise HTTPException(
            status_code=400,
            detail="Uploader name cannot exceed 100 characters.",
        )

    file_content = await file.read(MAX_EVIDENCE_SIZE + 1)

    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    if len(file_content) > MAX_EVIDENCE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size cannot exceed 10 MB.",
        )

    stored_filename = (
        f"{uuid.uuid4().hex}{extension}"
    )

    file_path = (
        INSURANCE_EVIDENCE_DIR / stored_filename
    )

    try:
        file_path.write_bytes(file_content)

        saved_evidence = save_insurance_evidence(
            inspection_id=inspection_id,
            assessment_id=assessment_id,
            original_file_name=original_filename,
            stored_file_name=stored_filename,
            content_type=expected_content_type,
            category=category,
            description=description,
            file_size=len(file_content),
            uploaded_by=uploaded_by or None,
        )

        if saved_evidence is None:
            file_path.unlink(missing_ok=True)

            raise HTTPException(
                status_code=404,
                detail=(
                    "Inspection or matching insurance assessment "
                    "was not found."
                ),
            )

        return {
            "message": "Insurance evidence uploaded successfully.",
            "evidence": saved_evidence,
            "download_url": (
                f"/api/insurance-evidence/"
                f"{saved_evidence['id']}/download"
            ),
        }

    except HTTPException:
        raise

    except Exception as exc:
        file_path.unlink(missing_ok=True)

        print(
            f"Failed to upload insurance evidence: "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=500,
            detail="Could not upload insurance evidence.",
        ) from exc

    finally:
        await file.close()


# --------------------------------------------------
# Insurance Evidence - List by Assessment
# --------------------------------------------------

@app.get(
    "/api/insurance-assessments/{assessment_id}/evidence",
    tags=["Insurance Evidence"],
)
def list_insurance_evidence(
    assessment_id: int,
    current_user: dict = Depends(get_current_user),
):
    try:
        records = get_insurance_evidence(
            assessment_id=assessment_id
        )

        return {
            "assessment_id": assessment_id,
            "count": len(records),
            "evidence": records,
        }

    except Exception as exc:
        print(
            f"Failed to retrieve insurance evidence: "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=500,
            detail="Could not retrieve insurance evidence.",
        ) from exc


# --------------------------------------------------
# Insurance Evidence - Download
# --------------------------------------------------

@app.get(
    "/api/insurance-evidence/{evidence_id}/download",
    tags=["Insurance Evidence"],
)
def download_insurance_evidence(
    evidence_id: int,
    current_user: dict = Depends(get_current_user),
):
    try:
        evidence = get_insurance_evidence_by_id(
            evidence_id
        )

        if evidence is None:
            raise HTTPException(
                status_code=404,
                detail="Insurance evidence not found.",
            )

        stored_filename = evidence.get(
            "stored_file_name"
        )

        if not stored_filename:
            raise HTTPException(
                status_code=404,
                detail="Stored evidence filename is missing.",
            )

        # Only use the stored filename, never a user-supplied path.
        safe_filename = Path(stored_filename).name

        file_path = (
            INSURANCE_EVIDENCE_DIR / safe_filename
        ).resolve()

        # Ensure the resolved path remains inside the evidence folder.
        if file_path.parent != INSURANCE_EVIDENCE_DIR.resolve():
            raise HTTPException(
                status_code=400,
                detail="Invalid evidence file path.",
            )

        if not file_path.is_file():
            raise HTTPException(
                status_code=404,
                detail="Evidence file is missing from storage.",
            )

        return FileResponse(
            path=file_path,
            media_type=evidence.get(
                "content_type",
                "application/octet-stream",
            ),
            filename=evidence.get(
                "original_file_name",
                "insurance_evidence",
            ),
        )

    except HTTPException:
        raise

    except Exception as exc:
        print(
            f"Failed to download insurance evidence: "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=500,
            detail="Could not download insurance evidence.",
        ) from exc
