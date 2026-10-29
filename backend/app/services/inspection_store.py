
import json
from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, String, Text, select, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session

from app.database import engine


class Base(DeclarativeBase):
    pass


class Inspection(Base):
    __tablename__ = "inspections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    image_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    detection_count: Mapped[int] = mapped_column(Integer, nullable=False)
    detections_json: Mapped[str] = mapped_column(Text, nullable=False)


def initialize_database():
    """Create the inspection table if it doesn't already exist."""
    Base.metadata.create_all(bind=engine)


def save_inspection(image_filename: str, detections: list) -> int:
    """Save one successful PPE detection."""
    with Session(engine) as session:
        inspection = Inspection(
            image_filename=image_filename[:255],
            detection_count=len(detections),
            detections_json=json.dumps(detections),
        )
        session.add(inspection)
        session.commit()
        session.refresh(inspection)
        return inspection.id


def get_recent_inspections(limit: int = 20) -> list:
    """Return the latest inspection records."""
    limit = max(1, min(limit, 100))

    with Session(engine) as session:
        statement = (
            select(Inspection)
            .order_by(Inspection.id.desc())
            .limit(limit)
        )
        rows = session.scalars(statement).all()

        return [
            {
                "id": row.id,
                "created_at": row.created_at.isoformat(),
                "image_filename": row.image_filename,
                "detection_count": row.detection_count,
                "detections": json.loads(row.detections_json),
            }
            for row in rows
        ]


def get_inspection_statistics() -> dict:
    """Calculate inspection statistics and PPE violation counts."""
    with Session(engine) as session:
        result = session.execute(
            select(
                func.count(Inspection.id),
                func.coalesce(func.sum(Inspection.detection_count), 0),
                func.max(Inspection.created_at),
            )
        ).one()

        total_inspections = result[0]
        total_detections = result[1]
        latest_inspection = result[2]

        average_detections = (
            round(total_detections / total_inspections, 2)
            if total_inspections
            else 0
        )

        rows = session.scalars(
            select(Inspection.detections_json)
        ).all()

        violation_classes = {
            "no_helmet",
            "no_goggle",
            "no_gloves",
            "no_boots",
            "no_vest",
        }

        violation_counts = {
            name: 0 for name in violation_classes
        }

        for detections_json in rows:
            try:
                detections = json.loads(detections_json)
            except (json.JSONDecodeError, TypeError):
                continue

            if not isinstance(detections, list):
                continue

            for detection in detections:
                if not isinstance(detection, dict):
                    continue

                class_name = (
                    str(detection.get("class_name", ""))
                    .strip()
                    .lower()
                    .replace(" ", "_")
                )

                if class_name in violation_counts:
                    violation_counts[class_name] += 1

        return {
            "total_inspections": total_inspections,
            "total_detections": total_detections,
            "average_detections_per_inspection": average_detections,
            "total_ppe_violations": sum(violation_counts.values()),
            "ppe_violation_breakdown": violation_counts,
            "latest_inspection": (
                latest_inspection.isoformat()
                if latest_inspection
                else None
            ),
        }
