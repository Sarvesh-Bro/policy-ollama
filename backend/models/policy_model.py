from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum


class PolicyType(str, Enum):
    privacy = "privacy"
    terms = "terms"
    cookie = "cookie"
    gdpr = "gdpr"
    ccpa = "ccpa"
    eula = "eula"
    custom = "custom"


class ToneStyle(str, Enum):
    formal = "formal"
    simplified = "simplified"
    strict_legal = "strict_legal"


class LengthStyle(str, Enum):
    short = "short"
    medium = "medium"
    detailed = "detailed"


class CreateProjectRequest(BaseModel):
    project_name: str = Field(..., min_length=1, max_length=100)
    policy_type: PolicyType
    company_name: str = Field(..., min_length=1)
    tone: ToneStyle = ToneStyle.formal
    length: LengthStyle = LengthStyle.medium


class MCQAnswers(BaseModel):
    project_name: str
    policy_type: PolicyType
    answers: Dict[str, Any]


class GeneratePolicyRequest(BaseModel):
    project_name: str
    policy_type: PolicyType
    answers: Dict[str, Any]
    tone: ToneStyle = ToneStyle.formal
    length: LengthStyle = LengthStyle.medium
    sections: Optional[List[str]] = None  # None = all sections


class ExportRequest(BaseModel):
    project_name: str
    policy_type: PolicyType
    format: str = "pdf"  # pdf, docx, html


class ProjectInfo(BaseModel):
    name: str
    policy_type: str
    created_at: str
    status: str
    sections_completed: int
    total_sections: int


class SectionOutput(BaseModel):
    section: str
    label: str
    content: str
    generated_at: str


class PolicyOutput(BaseModel):
    project_name: str
    policy_type: str
    sections: List[SectionOutput]
    merged_text: str
    generated_at: str
