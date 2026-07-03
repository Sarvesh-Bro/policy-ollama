from fastapi import APIRouter, HTTPException, BackgroundTasks, UploadFile, File, Form
from fastapi.responses import StreamingResponse, FileResponse
from typing import Optional, Dict, Any
from pathlib import Path
from pydantic import BaseModel
import io

from models.policy_model import (
    CreateProjectRequest, GeneratePolicyRequest,
    ExportRequest, MCQAnswers
)
from services.ollama_manager import get_status, pull_model
from services.mcq_service import get_questions, validate_answers
from services.storage_service import (
    create_project_dir, save_answers, list_projects,
    get_project_config, load_policy_output, delete_project
)
from services.export_service import export_policy
from services.log_service import get_logs, log_event
from engines.policy_engine import generate_policy_streaming, get_policy_analysis

router = APIRouter()


# ─── HEALTH ───────────────────────────────────────────────────────────────────

@router.get("/health")
async def health():
    ollama = await get_status()
    return {
        "status": "ok",
        "ollama": ollama
    }


# ─── OLLAMA ───────────────────────────────────────────────────────────────────

@router.get("/ollama/status")
async def ollama_status():
    return await get_status()


@router.post("/ollama/pull")
async def ollama_pull(model: Optional[str] = None):
    result = await pull_model(model)
    return result


# ─── PROJECTS ─────────────────────────────────────────────────────────────────

@router.get("/projects")
def list_all_projects():
    return list_projects()


@router.post("/projects")
def create_project(req: CreateProjectRequest):
    existing = get_project_config(req.project_name)
    if existing:
        raise HTTPException(status_code=409, detail=f"Project '{req.project_name}' already exists")
    
    config = create_project_dir(
        req.project_name,
        req.policy_type,
        {
            "company_name": req.company_name,
            "tone": req.tone,
            "length": req.length
        }
    )
    log_event(req.project_name, f"Project created: {req.policy_type}")
    return config


@router.get("/projects/{project_name}")
def get_project(project_name: str):
    config = get_project_config(project_name)
    if not config:
        raise HTTPException(status_code=404, detail="Project not found")
    return config


@router.delete("/projects/{project_name}")
def delete_project_route(project_name: str):
    config = get_project_config(project_name)
    if not config:
        raise HTTPException(status_code=404, detail="Project not found")
    deleted = delete_project(project_name)
    if not deleted:
        raise HTTPException(status_code=500, detail="Could not delete project")
    return {"deleted": True, "project_name": project_name}


@router.get("/projects/{project_name}/output/{policy_type}")
def get_policy_output(project_name: str, policy_type: str):
    data = load_policy_output(project_name, policy_type)
    if not data:
        raise HTTPException(status_code=404, detail="No generated output found")
    return data


# ─── MCQ ──────────────────────────────────────────────────────────────────────

@router.get("/mcq/{policy_type}")
def get_mcq_questions(policy_type: str):
    questions = get_questions(policy_type)
    if not questions:
        raise HTTPException(status_code=404, detail=f"No questions found for '{policy_type}'")
    return {"policy_type": policy_type, "questions": questions, "count": len(questions)}


@router.post("/mcq/validate")
def validate_mcq(req: MCQAnswers):
    questions = get_questions(req.policy_type)
    result = validate_answers(questions, req.answers)
    return result


@router.post("/mcq/save")
def save_mcq_answers(req: MCQAnswers):
    questions = get_questions(req.policy_type)
    validation = validate_answers(questions, req.answers)
    
    if not validation["valid"]:
        raise HTTPException(status_code=422, detail={"errors": validation["errors"]})
    
    normalized = validation["normalized"]

    # Sanitise key text fields — strip whitespace, never allow empty required strings
    for field in ("company_name", "website", "contact_email", "company_address"):
        if field in normalized and isinstance(normalized[field], str):
            normalized[field] = normalized[field].strip()

    # Reject obviously bad website values
    website = normalized.get("website", "")
    if website and not (website.startswith("http://") or website.startswith("https://") or "." in website):
        normalized["website"] = f"https://{website}"

    save_answers(req.project_name, req.policy_type, normalized)
    log_event(req.project_name, f"MCQ answers saved for {req.policy_type}")
    return {"saved": True, "normalized": normalized}


# ─── POLICY GENERATION (STREAMING SSE) ────────────────────────────────────────

@router.post("/policy/generate")
async def generate_policy(req: GeneratePolicyRequest):
    """
    Full streaming SSE endpoint.
    Returns Server-Sent Events: start → section_start → token → section_done → complete
    """
    config = get_project_config(req.project_name)
    if not config:
        raise HTTPException(status_code=404, detail="Project not found")
    
    log_event(req.project_name, f"Generation requested: {req.policy_type}")
    
    async def event_stream():
        async for event in generate_policy_streaming(
            project_name=req.project_name,
            policy_type=req.policy_type,
            answers=req.answers,
            tone=req.tone,
            length=req.length,
            sections=req.sections
        ):
            yield event
    
    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive"
        }
    )


# ─── EXPORT ───────────────────────────────────────────────────────────────────

@router.post("/export")
def export_generated_policy(req: ExportRequest):
    try:
        file_path = export_policy(req.project_name, req.policy_type, req.format)
        if file_path is None:
            raise ValueError("Export produced no file")
        
        media_types = {
            "pdf": "application/pdf",
            "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "html": "text/html",
            "txt": "text/plain"
        }
        media_type = media_types.get(req.format, "application/octet-stream")
        
        return FileResponse(
            path=str(file_path),
            media_type=media_type,
            filename=file_path.name
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")


# ─── LOGS ─────────────────────────────────────────────────────────────────────

@router.get("/logs")
def get_app_logs(lines: int = 100):
    return {"logs": get_logs(lines=lines)}


@router.get("/logs/{project_name}")
def get_project_logs(project_name: str, lines: int = 50):
    return {"logs": get_logs(project_name=project_name, lines=lines)}


# ─── GRC ANALYSIS ─────────────────────────────────────────────────────────────

class AnalysisRequest(BaseModel):
    project_name: str
    policy_type: str
    answers: Dict[str, Any] = {}

@router.post("/policy/analyze")
async def analyze_policy(req: AnalysisRequest):
    config = get_project_config(req.project_name)
    if not config:
        raise HTTPException(status_code=404, detail="Project not found")
    output = load_policy_output(req.project_name, req.policy_type)
    generated_sections = list(output["sections"].keys()) if output else []
    return await get_policy_analysis(req.project_name, req.policy_type, req.answers, generated_sections)


# ─── AI DOCUMENT ASSISTANT ────────────────────────────────────────────────────

@router.post("/assistant/process")
async def process_document(
    file: UploadFile = File(...),
    instruction: str = Form(...),
    mode: str = Form("correct"),       # correct | improve | format | compliance | all
    tone: str  = Form("formal"),
):
    """
    AI Document Assistant.
    Accepts a text/docx/pdf upload + user instruction.
    Returns processed document text via streaming SSE.
    """
    from services.ollama_manager import get_status
    status = await get_status()
    if not status.get("running"):
        raise HTTPException(status_code=503, detail="Ollama is not running")

    # Read file content
    raw_bytes = await file.read()
    doc_text  = ""

    filename  = file.filename or ""
    ext       = filename.rsplit(".", 1)[-1].lower() if "." in filename else "txt"

    if ext == "txt":
        doc_text = raw_bytes.decode("utf-8", errors="replace")
    elif ext == "docx":
        try:
            from docx import Document as DocxDoc
            with io.BytesIO(raw_bytes) as buf:
                d = DocxDoc(buf)
            doc_text = "\n".join(p.text for p in d.paragraphs if p.text.strip())
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Could not read DOCX: {e}")
    elif ext == "pdf":
        try:
            import pdfplumber
            with io.BytesIO(raw_bytes) as buf:
                with pdfplumber.open(buf) as pdf:
                    doc_text = "\n\n".join(p.extract_text() or "" for p in pdf.pages)
        except Exception:
            try:
                doc_text = raw_bytes.decode("utf-8", errors="replace")
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Could not read PDF: {e}")
    else:
        doc_text = raw_bytes.decode("utf-8", errors="replace")

    if not doc_text.strip():
        raise HTTPException(status_code=400, detail="Document appears to be empty or unreadable.")

    # Build the assistant prompt
    MODE_INSTRUCTIONS = {
        "correct": (
            "Carefully correct the document below. Fix: grammar, spelling, punctuation, awkward phrasing, "
            "inconsistent formatting, and unclear sentences. Preserve all legal meaning exactly."
        ),
        "improve": (
            "Improve the document below for clarity, professionalism, and legal soundness. "
            "Strengthen weak phrasing, improve structure, eliminate redundancy. "
            "Preserve all factual and legal substance."
        ),
        "format": (
            "Reformat the document below into a clean, professionally structured legal document. "
            "Add proper headings (## Section Name), numbered lists where appropriate, bold key legal terms, "
            "consistent paragraph spacing. Do NOT change the substantive content."
        ),
        "compliance": (
            "Review the document below for compliance gaps. "
            "Identify missing required clauses, vague language, and potential legal risks. "
            "Then produce an improved version with compliance gaps filled in. "
            "Flag each change with a brief inline note in [brackets]."
        ),
        "all": (
            "Perform all of the following on the document: "
            "(1) Correct grammar, spelling and formatting; "
            "(2) Improve clarity and professional tone; "
            "(3) Add proper document structure with headings and lists; "
            "(4) Identify and fill compliance gaps; "
            "(5) Bold key legal terms. "
            "Output the fully improved document only."
        ),
    }

    base_instruction = MODE_INSTRUCTIONS.get(mode, MODE_INSTRUCTIONS["correct"])

    # Build truncation note separately to avoid backslash in f-string (Python <3.12)
    doc_limit = 16000
    doc_excerpt = doc_text[:doc_limit]
    truncation_note = "...[document truncated — process all text above completely]" if len(doc_text) > doc_limit else ""

    assistant_prompt = (
        "You are a senior legal document editor and compliance specialist.\n\n"
        "══════════════════════════════════════════\n"
        "CRITICAL INSTRUCTION CONTRACT\n"
        "══════════════════════════════════════════\n"
        "The user has provided a specific instruction below.\n"
        "You MUST execute this instruction EXACTLY and completely.\n"
        "You MUST NOT ignore, override, or partially apply the user instruction.\n"
        "The user instruction takes the HIGHEST priority over everything else.\n\n"
        "USER INSTRUCTION (HIGHEST PRIORITY):\n"
        f"{instruction}\n\n"
        "BASE TASK:\n"
        f"{base_instruction}\n\n"
        "OUTPUT RULES:\n"
        "1. Output ONLY the complete processed document text — every section, from start to finish\n"
        "2. Do NOT truncate, summarise, or stop early — output the ENTIRE processed document\n"
        "3. Do NOT include preambles like \"Sure, here is...\" or \"Here's the corrected...\"\n"
        "4. Do NOT add meta-commentary or closing remarks at the end\n"
        "5. Use ## headings for sections and **bold** for key legal terms\n"
        f"6. Tone: {tone}\n\n"
        "══════════════════════════════════════════\n"
        f"DOCUMENT TO PROCESS ({len(doc_text)} chars):\n"
        "══════════════════════════════════════════\n"
        f"{doc_excerpt}\n"
        f"{truncation_note}\n\n"
        "BEGIN PROCESSED DOCUMENT:"
    )

    from engines.generation_engine import stream_generate
    from engines.response_cleaner import clean_response

    async def sse_stream():
        import json
        full_text = ""
        async for token in stream_generate(assistant_prompt):
            full_text += token
            yield f"event: token\ndata: {json.dumps({'token': token})}\n\n"
        cleaned = clean_response(full_text)
        yield f"event: complete\ndata: {json.dumps({'text': cleaned})}\n\n"

    return StreamingResponse(
        sse_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ─── AI ASSISTANT — REAL DOCX DOWNLOAD ────────────────────────────────────────

class AssistantDocxRequest(BaseModel):
    text: str
    filename: str = "processed_document"


@router.post("/assistant/download/docx")
def assistant_download_docx(req: AssistantDocxRequest):
    """Convert AI-processed text to a valid .docx file and return for download."""
    import re
    from docx import Document
    from docx.shared import Pt, RGBColor, Cm
    from docx.enum.text import WD_ALIGN_PARAGRAPH

    def parse_bold_segments(text: str):
        """Split a line into (run_text, is_bold) tuples based on **markers**."""
        segments = []
        for part in re.split(r'(\*\*.+?\*\*)', text):
            if part.startswith('**') and part.endswith('**') and len(part) > 4:
                segments.append((part[2:-2], True))
            else:
                segments.append((part, False))
        return segments

    doc = Document()
    for section in doc.sections:
        section.top_margin = Cm(2.5)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.5)
        section.right_margin = Cm(2.5)

    raw_text = req.text.strip()
    blocks = re.split(r'\n\n+', raw_text)

    for block in blocks:
        block = block.strip()
        if not block:
            continue

        # Detect markdown headings: ## Heading or # Heading
        h_match = re.match(r'^(#{1,3})\s+(.+)', block)
        if h_match:
            level = len(h_match.group(1))
            heading_text = h_match.group(2).strip()
            p = doc.add_paragraph()
            run = p.add_run(heading_text)
            run.bold = True
            font_sizes = {1: 18, 2: 14, 3: 12}
            run.font.size = Pt(font_sizes.get(level, 13))
            run.font.color.rgb = RGBColor(0x1e, 0x3a, 0x5f)
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.space_after = Pt(4)
        else:
            # Regular paragraph — render inline bold segments
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(6)
            for seg_text, is_bold in parse_bold_segments(block):
                if not seg_text:
                    continue
                r = p.add_run(seg_text)
                r.bold = is_bold
                r.font.size = Pt(10.5)

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)

    safe_name = re.sub(r'[^\w\-]', '_', req.filename)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.docx"'},
    )