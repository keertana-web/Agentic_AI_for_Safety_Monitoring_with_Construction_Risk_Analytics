
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.services.ppe_detector import detector
from app.services.inspection_store import save_inspection


router = APIRouter(prefix="/api/detection", tags=["Detection"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/ppe")
async def detect_ppe(file: UploadFile = File(...)):
    try:
        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=415,
                detail="Upload a JPEG, PNG, or WebP image.",
            )

        contents = await file.read(MAX_FILE_SIZE + 1)

        if not contents:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty.",
            )

        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Image must be 10 MB or smaller.",
            )

        filename = Path(file.filename or "image.jpg").name
        suffix = Path(filename).suffix.lower()

        if suffix not in {".jpg", ".jpeg", ".png", ".webp"}:
            suffix = ".jpg"

        with NamedTemporaryFile(suffix=suffix, delete=False) as temp:
            temp.write(contents)
            temp_path = Path(temp.name)

        try:
            result = detector.detect(str(temp_path))
        finally:
            temp_path.unlink(missing_ok=True)

        # Save the inspection without changing the response sent to the frontend.
        try:
            save_inspection(
                image_filename=filename,
                detections=result.get("detections", []),
            )
        except Exception as exc:
            print(
                f"Warning: PPE detection succeeded, but saving to PostgreSQL "
                f"failed: {type(exc).__name__}: {exc}"
            )

        return result

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Image detection failed: {type(exc).__name__}",
        ) from exc
    finally:
        await file.close()
