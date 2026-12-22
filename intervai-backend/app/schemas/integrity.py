from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict

class IntegrityEventBase(BaseModel):
    event: Optional[str] = None
    event_type: Optional[str] = None
    severity: str
    penalty: int
    confidence: float = 1.0
    warning_issued: Optional[bool] = None
    warningIssued: Optional[bool] = None
    description: Optional[str] = None
    metadata_json: Optional[str] = None

class IntegrityEventCreate(IntegrityEventBase):
    pass

class IntegrityEventResponse(BaseModel):
    id: int
    session_id: int
    event_type: str
    severity: str
    penalty: int
    confidence: float
    warning_issued: bool
    description: Optional[str]
    timestamp: datetime
    metadata_json: Optional[str]

    model_config = ConfigDict(from_attributes=True)

class IntegrityReportResponse(BaseModel):
    id: int
    session_id: int
    integrity_score: int
    risk_level: str
    total_warnings: int
    created_at: datetime
    events: List[IntegrityEventResponse] = []

    model_config = ConfigDict(from_attributes=True)
