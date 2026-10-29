
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.services.inspection_store import (
    initialize_database,
    get_recent_inspections,
    get_inspection_statistics,

)
from app.routes.detection import router as detection_router


app = FastAPI(
    title="BuildSure AI API",
    description="Construction-site PPE detection API",
    version="0.1.0",
)

initialize_database()

# Development configuration. Restrict origins before production deployment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(detection_router)


@app.get("/")
def root():
    return {
        "message": "BuildSure AI API is running",
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/inspections", tags=["Inspections"])
def list_inspections(
    limit: int = Query(default=20, ge=1, le=100),
):
    try:
        return {
            "count": len(records := get_recent_inspections(limit)),
            "inspections": records,
        }
    except Exception as exc:
        print(f"Failed to retrieve inspections: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve inspection history.",
        ) from exc
    
@app.get("/api/statistics", tags=["Dashboard"])
def dashboard_statistics():
    return get_inspection_statistics()
