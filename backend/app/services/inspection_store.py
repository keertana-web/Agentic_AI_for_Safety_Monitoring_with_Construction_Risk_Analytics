import json
from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    Integer,
    String,
    Text,
    Float,
    ForeignKey,
    select,
    func,
    inspect,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session

from app.database import engine


# --------------------------------------------------
# Database Base
# --------------------------------------------------

class Base(DeclarativeBase):
    pass


# --------------------------------------------------
# User Model
# --------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), default="user", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --------------------------------------------------
# Zone Model
# --------------------------------------------------

class Zone(Base):
    __tablename__ = "zones"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)


# --------------------------------------------------
# Inspection Model
# --------------------------------------------------

class Inspection(Base):
    __tablename__ = "inspections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    zone_id: Mapped[int | None] = mapped_column(
        ForeignKey("zones.id"), nullable=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    image_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    detection_count: Mapped[int] = mapped_column(Integer, nullable=False)
    detections_json: Mapped[str] = mapped_column(Text, nullable=False)


# --------------------------------------------------
# Safety Event Model
# --------------------------------------------------

class SafetyEvent(Base):
    __tablename__ = "safety_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspections.id"), nullable=False, index=True
    )
    violation_type: Mapped[str] = mapped_column(String(100), nullable=False)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    risk_level: Mapped[str] = mapped_column(
        String(30), nullable=False, default="Review"
    )
    risk_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="Pending"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --------------------------------------------------
# Policy Checklist Model
# --------------------------------------------------

class PolicyChecklist(Base):
    __tablename__ = "policy_checklists"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspections.id"),
        unique=True,
        nullable=False,
        index=True,
    )
    items_json: Mapped[str] = mapped_column(Text, nullable=False)
    overall_status: Mapped[str] = mapped_column(String(30), nullable=False)
    reviewer: Mapped[str | None] = mapped_column(String(100), nullable=True)
    reviewed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --------------------------------------------------
# Regulatory Check Model
# --------------------------------------------------

class RegulatoryCheck(Base):
    __tablename__ = "regulatory_checks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspections.id"), nullable=False, index=True
    )
    framework: Mapped[str] = mapped_column(String(150), nullable=False)
    rule_code: Mapped[str] = mapped_column(String(100), nullable=False)
    rule_title: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="Not checked"
    )
    reviewer: Mapped[str | None] = mapped_column(String(100), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    evidence_json: Mapped[str] = mapped_column(
        Text, nullable=False, default="[]"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --------------------------------------------------
# Insurance Assessment Model
# --------------------------------------------------

class InsuranceAssessment(Base):
    __tablename__ = "insurance_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspections.id"), nullable=False, index=True
    )
    severity: Mapped[str] = mapped_column(String(30), nullable=False)
    risk_score: Mapped[int] = mapped_column(Integer, nullable=False)
    assessment_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --------------------------------------------------
# NEW: Insurance Evidence Model
# --------------------------------------------------

class InsuranceEvidence(Base):
    __tablename__ = "insurance_evidence"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspections.id"),
        nullable=False,
        index=True,
    )

    assessment_id: Mapped[int] = mapped_column(
        ForeignKey("insurance_assessments.id"),
        nullable=False,
        index=True,
    )

    original_file_name: Mapped[str] = mapped_column(
        String(255), nullable=False
    )

    stored_file_name: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )

    content_type: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    category: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    file_size: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    uploaded_by: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --------------------------------------------------
# Default Construction Zones
# --------------------------------------------------

DEFAULT_ZONES = [
    {
        "name": "Excavation Area",
        "description": "Foundation and excavation work area",
    },
    {
        "name": "Welding Area",
        "description": "Welding and metal fabrication work area",
    },
    {
        "name": "Material Storage",
        "description": "Construction material storage area",
    },
]


# --------------------------------------------------
# Database Initialization
# --------------------------------------------------

def initialize_database():
    """Create tables, migrate existing inspections, and seed zones."""

    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)

    columns = {
        column["name"]
        for column in inspector.get_columns("inspections")
    }

    if "zone_id" not in columns:
        with engine.begin() as connection:
            connection.exec_driver_sql(
                """
                ALTER TABLE inspections
                ADD COLUMN zone_id INTEGER REFERENCES zones(id)
                """
            )

    with engine.begin() as connection:
        connection.exec_driver_sql(
            """
            CREATE INDEX IF NOT EXISTS ix_inspections_zone_id
            ON inspections (zone_id)
            """
        )

    with Session(engine) as session:
        for zone_data in DEFAULT_ZONES:
            existing = session.scalar(
                select(Zone).where(Zone.name == zone_data["name"])
            )

            if existing is None:
                session.add(Zone(**zone_data))

        session.commit()


# --------------------------------------------------
# Zone Functions
# --------------------------------------------------

def get_zones() -> list:
    with Session(engine) as session:
        rows = session.scalars(
            select(Zone)
            .where(Zone.is_active.is_(True))
            .order_by(Zone.id)
        ).all()

        return [
            {
                "id": row.id,
                "name": row.name,
                "description": row.description,
            }
            for row in rows
        ]


def get_zone_by_id(zone_id: int) -> dict | None:
    with Session(engine) as session:
        zone = session.get(Zone, zone_id)

        if zone is None or not zone.is_active:
            return None

        return {
            "id": zone.id,
            "name": zone.name,
            "description": zone.description,
        }


# --------------------------------------------------
# Inspection Functions
# --------------------------------------------------

def save_inspection(
    image_filename: str,
    detections: list,
    zone_id: int | None = None,
) -> int:
    with Session(engine) as session:
        inspection = Inspection(
            zone_id=zone_id,
            image_filename=image_filename[:255],
            detection_count=len(detections),
            detections_json=json.dumps(detections),
        )

        session.add(inspection)
        session.commit()
        session.refresh(inspection)

        return inspection.id


def get_recent_inspections(limit: int = 20) -> list:
    limit = max(1, min(limit, 100))

    with Session(engine) as session:
        statement = (
            select(Inspection, Zone.name)
            .outerjoin(Zone, Inspection.zone_id == Zone.id)
            .order_by(Inspection.id.desc())
            .limit(limit)
        )

        rows = session.execute(statement).all()

        return [
            {
                "id": inspection.id,
                "zone_id": inspection.zone_id,
                "zone_name": zone_name,
                "created_at": inspection.created_at.isoformat(),
                "image_filename": inspection.image_filename,
                "detection_count": inspection.detection_count,
                "detections": json.loads(inspection.detections_json),
            }
            for inspection, zone_name in rows
        ]


# --------------------------------------------------
# Dashboard Statistics
# --------------------------------------------------

def get_inspection_statistics() -> dict:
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


# --------------------------------------------------
# Safety Event Functions
# --------------------------------------------------

def save_safety_event(
    inspection_id: int,
    violation_type: str,
    confidence: float | None = None,
    risk_level: str = "Review",
    risk_score: float | None = None,
    status: str = "Pending",
) -> int:
    with Session(engine) as session:
        event = SafetyEvent(
            inspection_id=inspection_id,
            violation_type=violation_type,
            confidence=confidence,
            risk_level=risk_level,
            risk_score=risk_score,
            status=status,
        )

        session.add(event)
        session.commit()
        session.refresh(event)

        return event.id


def get_recent_safety_events(limit: int = 50) -> list:
    limit = max(1, min(limit, 100))

    with Session(engine) as session:
        statement = (
            select(SafetyEvent)
            .order_by(SafetyEvent.id.desc())
            .limit(limit)
        )

        rows = session.scalars(statement).all()

        return [
            {
                "id": row.id,
                "inspection_id": row.inspection_id,
                "violation_type": row.violation_type,
                "confidence": row.confidence,
                "risk_level": row.risk_level,
                "risk_score": row.risk_score,
                "status": row.status,
                "created_at": row.created_at.isoformat(),
            }
            for row in rows
        ]


def update_safety_event_status(
    event_id: int,
    status: str,
) -> dict | None:
    allowed_statuses = {
        "Pending",
        "Reviewed",
        "Resolved",
    }

    if status not in allowed_statuses:
        raise ValueError(
            f"Invalid status. Allowed values: {', '.join(sorted(allowed_statuses))}"
        )

    with Session(engine) as session:
        event = session.get(SafetyEvent, event_id)

        if event is None:
            return None

        event.status = status

        session.commit()
        session.refresh(event)

        return {
            "id": event.id,
            "inspection_id": event.inspection_id,
            "violation_type": event.violation_type,
            "confidence": event.confidence,
            "risk_level": event.risk_level,
            "risk_score": event.risk_score,
            "status": event.status,
            "created_at": event.created_at.isoformat(),
        }


# --------------------------------------------------
# Policy Checklist Functions
# --------------------------------------------------

def save_policy_checklist(
    inspection_id: int,
    items: dict,
    overall_status: str,
    reviewer: str | None = None,
) -> dict | None:
    with Session(engine) as session:
        inspection = session.get(Inspection, inspection_id)

        if inspection is None:
            return None

        checklist = session.scalar(
            select(PolicyChecklist).where(
                PolicyChecklist.inspection_id == inspection_id
            )
        )

        if checklist is None:
            checklist = PolicyChecklist(
                inspection_id=inspection_id,
                items_json=json.dumps(items),
                overall_status=overall_status,
                reviewer=reviewer,
            )
            session.add(checklist)
        else:
            checklist.items_json = json.dumps(items)
            checklist.overall_status = overall_status
            checklist.reviewer = reviewer
            checklist.reviewed_at = datetime.now(timezone.utc)

        session.commit()
        session.refresh(checklist)

        return {
            "id": checklist.id,
            "inspection_id": checklist.inspection_id,
            "items": json.loads(checklist.items_json),
            "overall_status": checklist.overall_status,
            "reviewer": checklist.reviewer,
            "reviewed_at": checklist.reviewed_at.isoformat(),
        }


def get_policy_checklists(limit: int = 50) -> list:
    limit = max(1, min(limit, 100))

    with Session(engine) as session:
        statement = (
            select(PolicyChecklist, Inspection, Zone.name)
            .join(Inspection, PolicyChecklist.inspection_id == Inspection.id)
            .outerjoin(Zone, Inspection.zone_id == Zone.id)
            .order_by(PolicyChecklist.id.desc())
            .limit(limit)
        )

        rows = session.execute(statement).all()

        return [
            {
                "id": checklist.id,
                "inspection_id": inspection.id,
                "zone_id": inspection.zone_id,
                "zone_name": zone_name,
                "items": json.loads(checklist.items_json),
                "overall_status": checklist.overall_status,
                "reviewer": checklist.reviewer,
                "reviewed_at": checklist.reviewed_at.isoformat(),
            }
            for checklist, inspection, zone_name in rows
        ]


def get_policy_checklist_for_inspection(
    inspection_id: int,
) -> dict | None:
    with Session(engine) as session:
        statement = (
            select(PolicyChecklist, Inspection, Zone.name)
            .join(Inspection, PolicyChecklist.inspection_id == Inspection.id)
            .outerjoin(Zone, Inspection.zone_id == Zone.id)
            .where(PolicyChecklist.inspection_id == inspection_id)
        )

        result = session.execute(statement).first()

        if result is None:
            return None

        checklist, inspection, zone_name = result

        return {
            "id": checklist.id,
            "inspection_id": inspection.id,
            "zone_id": inspection.zone_id,
            "zone_name": zone_name,
            "items": json.loads(checklist.items_json),
            "overall_status": checklist.overall_status,
            "reviewer": checklist.reviewer,
            "reviewed_at": checklist.reviewed_at.isoformat(),
        }


# --------------------------------------------------
# Regulatory Check Functions
# --------------------------------------------------

def save_regulatory_check(
    inspection_id: int,
    framework: str,
    rule_code: str,
    rule_title: str,
    status: str,
    reviewer: str | None = None,
    notes: str | None = None,
    evidence: list | None = None,
) -> dict | None:
    with Session(engine) as session:
        inspection = session.get(Inspection, inspection_id)

        if inspection is None:
            return None

        record = RegulatoryCheck(
            inspection_id=inspection_id,
            framework=framework,
            rule_code=rule_code,
            rule_title=rule_title,
            status=status,
            reviewer=reviewer,
            notes=notes,
            evidence_json=json.dumps(evidence or []),
        )

        session.add(record)
        session.commit()
        session.refresh(record)

        return {
            "id": record.id,
            "inspection_id": record.inspection_id,
            "framework": record.framework,
            "rule_code": record.rule_code,
            "rule_title": record.rule_title,
            "status": record.status,
            "reviewer": record.reviewer,
            "notes": record.notes,
            "evidence": json.loads(record.evidence_json),
            "created_at": record.created_at.isoformat(),
        }


def get_regulatory_checks(
    inspection_id: int | None = None,
    limit: int = 100,
) -> list:
    limit = max(1, min(limit, 500))

    with Session(engine) as session:
        statement = select(RegulatoryCheck)

        if inspection_id is not None:
            statement = statement.where(
                RegulatoryCheck.inspection_id == inspection_id
            )

        statement = (
            statement
            .order_by(RegulatoryCheck.id.desc())
            .limit(limit)
        )

        records = session.scalars(statement).all()

        return [
            {
                "id": record.id,
                "inspection_id": record.inspection_id,
                "framework": record.framework,
                "rule_code": record.rule_code,
                "rule_title": record.rule_title,
                "status": record.status,
                "reviewer": record.reviewer,
                "notes": record.notes,
                "evidence": json.loads(record.evidence_json),
                "created_at": record.created_at.isoformat(),
            }
            for record in records
        ]


# --------------------------------------------------
# Insurance Assessment Functions
# --------------------------------------------------

def save_insurance_assessment(
    inspection_id: int,
    assessment: dict,
) -> dict | None:
    with Session(engine) as session:
        inspection = session.get(Inspection, inspection_id)

        if inspection is None:
            return None

        record = InsuranceAssessment(
            inspection_id=inspection_id,
            severity=str(assessment.get("severity", "Unknown")),
            risk_score=int(assessment.get("risk_score", 0)),
            assessment_json=json.dumps(assessment),
        )

        session.add(record)
        session.commit()
        session.refresh(record)

        return {
            "id": record.id,
            "inspection_id": record.inspection_id,
            "severity": record.severity,
            "risk_score": record.risk_score,
            "assessment": json.loads(record.assessment_json),
            "created_at": record.created_at.isoformat(),
        }


def get_insurance_assessments(
    inspection_id: int | None = None,
    limit: int = 100,
) -> list:
    limit = max(1, min(limit, 500))

    with Session(engine) as session:
        statement = select(InsuranceAssessment)

        if inspection_id is not None:
            statement = statement.where(
                InsuranceAssessment.inspection_id == inspection_id
            )

        statement = (
            statement
            .order_by(InsuranceAssessment.id.desc())
            .limit(limit)
        )

        records = session.scalars(statement).all()

        return [
            {
                "id": record.id,
                "inspection_id": record.inspection_id,
                "severity": record.severity,
                "risk_score": record.risk_score,
                "assessment": json.loads(record.assessment_json),
                "created_at": record.created_at.isoformat(),
            }
            for record in records
        ]


# --------------------------------------------------
# NEW: Insurance Evidence Functions
# --------------------------------------------------

def save_insurance_evidence(
    inspection_id: int,
    assessment_id: int,
    original_file_name: str,
    stored_file_name: str,
    content_type: str,
    category: str,
    file_size: int,
    description: str | None = None,
    uploaded_by: str | None = None,
) -> dict | None:
    """
    Save evidence metadata linked to an existing inspection
    and its insurance assessment.

    The actual uploaded file is stored separately on disk.
    """

    with Session(engine) as session:
        inspection = session.get(Inspection, inspection_id)
        assessment = session.get(InsuranceAssessment, assessment_id)

        if inspection is None or assessment is None:
            return None

        if assessment.inspection_id != inspection_id:
            return None

        record = InsuranceEvidence(
            inspection_id=inspection_id,
            assessment_id=assessment_id,
            original_file_name=original_file_name[:255],
            stored_file_name=stored_file_name[:255],
            content_type=content_type[:100],
            category=category[:100],
            description=description,
            file_size=file_size,
            uploaded_by=uploaded_by[:100] if uploaded_by else None,
        )

        session.add(record)
        session.commit()
        session.refresh(record)

        return {
            "id": record.id,
            "inspection_id": record.inspection_id,
            "assessment_id": record.assessment_id,
            "original_file_name": record.original_file_name,
            "content_type": record.content_type,
            "category": record.category,
            "description": record.description,
            "file_size": record.file_size,
            "uploaded_by": record.uploaded_by,
            "created_at": record.created_at.isoformat(),
        }


def get_insurance_evidence(
    assessment_id: int,
) -> list:
    """Retrieve all evidence metadata for one assessment."""

    with Session(engine) as session:
        records = session.scalars(
            select(InsuranceEvidence)
            .where(InsuranceEvidence.assessment_id == assessment_id)
            .order_by(InsuranceEvidence.id.desc())
        ).all()

        return [
            {
                "id": record.id,
                "inspection_id": record.inspection_id,
                "assessment_id": record.assessment_id,
                "original_file_name": record.original_file_name,
                "content_type": record.content_type,
                "category": record.category,
                "description": record.description,
                "file_size": record.file_size,
                "uploaded_by": record.uploaded_by,
                "created_at": record.created_at.isoformat(),
            }
            for record in records
        ]


def get_insurance_evidence_by_id(
    evidence_id: int,
) -> dict | None:
    """Retrieve one evidence record, including its stored filename."""

    with Session(engine) as session:
        record = session.get(InsuranceEvidence, evidence_id)

        if record is None:
            return None

        return {
            "id": record.id,
            "inspection_id": record.inspection_id,
            "assessment_id": record.assessment_id,
            "original_file_name": record.original_file_name,
            "stored_file_name": record.stored_file_name,
            "content_type": record.content_type,
            "category": record.category,
            "description": record.description,
            "file_size": record.file_size,
            "uploaded_by": record.uploaded_by,
            "created_at": record.created_at.isoformat(),
        }