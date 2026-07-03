from pathlib import Path
from datetime import datetime
from typing import Optional
import re
from core.config import settings
from core.constants import SECTION_LABELS
from services.storage_service import load_policy_output, _project_path


def _parse_bold_runs(text: str):
    """Split text into list of (run_text, is_bold) tuples for DOCX inline bold."""
    import re as _re
    segments = []
    for part in _re.split(r"(\*\*.+?\*\*)", text):
        if part.startswith("**") and part.endswith("**") and len(part) > 4:
            segments.append((part[2:-2], True))
        else:
            segments.append((part, False))
    return segments



def export_policy(project_name: str, policy_type: str, format: str) -> Optional[Path]:
    """Export policy to specified format. Returns path to generated file."""
    data = load_policy_output(project_name, policy_type)
    if not data:
        raise ValueError(f"No generated policy found for {project_name}/{policy_type}")
    
    sections = data.get("sections", {})
    merged = data.get("merged", "")
    company_name = _get_company_name(project_name)
    
    exports_dir = _project_path(project_name) / "exports"
    exports_dir.mkdir(exist_ok=True)
    
    if format == "pdf":
        return _export_pdf(sections, merged, company_name, policy_type, exports_dir)
    elif format == "docx":
        return _export_docx(sections, merged, company_name, policy_type, exports_dir)
    elif format == "html":
        return _export_html(sections, merged, company_name, policy_type, exports_dir)
    elif format == "txt":
        path = exports_dir / f"{policy_type}_policy.txt"
        path.write_text(merged, encoding="utf-8")
        return path
    else:
        raise ValueError(f"Unsupported export format: {format}")


def _get_company_name(project_name: str) -> str:
    from services.storage_service import get_project_config
    config = get_project_config(project_name)
    return config.get("company_name", project_name) if config else project_name


def _export_pdf(sections: dict, merged: str, company_name: str, policy_type: str, exports_dir: Path) -> Path:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
    from reportlab.lib.enums import TA_LEFT, TA_CENTER

    path = exports_dir / f"{policy_type}_policy.pdf"
    
    doc = SimpleDocTemplate(
        str(path),
        pagesize=A4,
        rightMargin=20*mm,
        leftMargin=20*mm,
        topMargin=25*mm,
        bottomMargin=20*mm
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        "Title", parent=styles["Normal"],
        fontSize=20, fontName="Helvetica-Bold",
        textColor=colors.HexColor("#1e3a5f"),
        spaceAfter=4, alignment=TA_CENTER
    )
    subtitle_style = ParagraphStyle(
        "Subtitle", parent=styles["Normal"],
        fontSize=10, fontName="Helvetica",
        textColor=colors.HexColor("#666666"),
        spaceAfter=20, alignment=TA_CENTER
    )
    heading_style = ParagraphStyle(
        "Heading", parent=styles["Normal"],
        fontSize=13, fontName="Helvetica-Bold",
        textColor=colors.HexColor("#1e3a5f"),
        spaceBefore=14, spaceAfter=6
    )
    body_style = ParagraphStyle(
        "Body", parent=styles["Normal"],
        fontSize=10, fontName="Helvetica",
        textColor=colors.HexColor("#333333"),
        spaceAfter=8, leading=16
    )
    
    story = []
    
    # Title
    policy_titles = {
        "privacy": "Privacy Policy",
        "terms": "Terms and Conditions",
        "cookie": "Cookie Policy",
        "gdpr": "GDPR Privacy Notice",
        "ccpa": "CCPA Privacy Notice",
        "eula": "End User License Agreement", "custom": "Custom Policy"
    }
    title = policy_titles.get(policy_type, f"{policy_type.title()} Policy")
    story.append(Paragraph(title, title_style))
    story.append(Paragraph(f"{company_name} | Effective: {datetime.now().strftime('%B %d, %Y')}", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#1e3a5f")))
    story.append(Spacer(1, 12))
    
    # Sections
    for i, (section_key, content) in enumerate(sections.items(), 1):
        label = SECTION_LABELS.get(section_key, section_key.replace("_", " ").title())
        story.append(Paragraph(f"{i}. {label}", heading_style))
        
        # Split content into paragraphs
        for para in content.strip().split("\n\n"):
            para = para.strip()
            if not para:
                continue
            # Strip markdown heading markers
            para = re.sub(r"^#{1,3}\s+", "", para, flags=re.MULTILINE)
            # Escape XML special chars FIRST
            para = para.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            # Then convert **bold** markers to ReportLab <b> tags
            para = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", para)
            # Strip any remaining lone asterisks
            para = re.sub(r"(?<!\*)\*(?!\*)", "", para)
            story.append(Paragraph(para, body_style))
        
        story.append(Spacer(1, 6))
    
    doc.build(story)
    return path


def _export_docx(sections: dict, merged: str, company_name: str, policy_type: str, exports_dir: Path) -> Path:
    from docx import Document
    from docx.shared import Pt, RGBColor, Inches, Cm
    from docx.enum.text import WD_ALIGN_PARAGRAPH

    path = exports_dir / f"{policy_type}_policy.docx"
    doc = Document()
    
    # Page margins
    for section in doc.sections:
        section.top_margin = Cm(2.5)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.5)
        section.right_margin = Cm(2.5)
    
    # Title
    policy_titles = {
        "privacy": "Privacy Policy",
        "terms": "Terms and Conditions",
        "cookie": "Cookie Policy",
        "gdpr": "GDPR Privacy Notice",
        "ccpa": "CCPA Privacy Notice",
        "eula": "End User License Agreement", "custom": "Custom Policy"
    }
    title_text = policy_titles.get(policy_type, f"{policy_type.title()} Policy")
    
    title_para = doc.add_paragraph()
    title_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title_para.add_run(title_text)
    run.bold = True
    run.font.size = Pt(22)
    run.font.color.rgb = RGBColor(0x1e, 0x3a, 0x5f)
    
    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_run = subtitle.add_run(f"{company_name} | Effective: {datetime.now().strftime('%B %d, %Y')}")
    sub_run.font.size = Pt(10)
    sub_run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)
    
    doc.add_paragraph()  # spacer
    
    # Sections
    for i, (section_key, content) in enumerate(sections.items(), 1):
        label = SECTION_LABELS.get(section_key, section_key.replace("_", " ").title())
        
        heading = doc.add_paragraph()
        h_run = heading.add_run(f"{i}. {label}")
        h_run.bold = True
        h_run.font.size = Pt(13)
        h_run.font.color.rgb = RGBColor(0x1e, 0x3a, 0x5f)
        
        for para in content.strip().split("\n\n"):
            para = para.strip()
            if not para:
                continue
            # Strip markdown heading markers
            para = re.sub(r"^#{1,3}\s+", "", para, flags=re.MULTILINE)
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(6)
            # Render inline bold segments (** markers → actual bold runs)
            for seg_text, is_bold in _parse_bold_runs(para):
                if not seg_text:
                    continue
                r = p.add_run(seg_text)
                r.bold = is_bold
                r.font.size = Pt(10)
    
    doc.save(str(path))
    return path


def _export_html(sections: dict, merged: str, company_name: str, policy_type: str, exports_dir: Path) -> Path:
    import re

    policy_titles = {
        "privacy": "Privacy Policy",
        "terms": "Terms and Conditions",
        "cookie": "Cookie Policy",
        "gdpr": "GDPR Privacy Notice",
        "ccpa": "CCPA Privacy Notice",
        "eula": "End User License Agreement", "custom": "Custom Policy"
    }
    title = policy_titles.get(policy_type, f"{policy_type.title()} Policy")
    date_str = datetime.now().strftime("%B %d, %Y")

    def render_content(raw: str) -> str:
        """Convert raw LLM text with markdown artifacts to clean HTML."""
        # Remove ### headings (turn into bold paragraph)
        raw = re.sub(r'^###\s+(.+)$', r'<p class="sub-heading">\1</p>', raw, flags=re.MULTILINE)
        raw = re.sub(r'^##\s+(.+)$', r'<p class="sub-heading">\1</p>', raw, flags=re.MULTILINE)
        # Bold: **text**
        raw = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', raw)
        # Italic: *text*
        raw = re.sub(r'\*(.+?)\*', r'<em>\1</em>', raw)
        # Numbered list lines: "1. " "2. " etc
        lines = raw.split('\n')
        html_parts = []
        in_ol   = False   # numbered list (1. 2. 3.)
        in_ul   = False   # dash/bullet list (- item)
        for line in lines:
            stripped = line.strip()
            if not stripped:
                if in_ol:
                    html_parts.append('</ol>')
                    in_ol = False
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                continue
            # Numbered list: "1. item" or "2. item"
            ol_match = re.match(r'^(\d+)\.\s+(.+)', stripped)
            # Dash/bullet list: "- item" or "* item"
            ul_match = re.match(r'^[-\*]\s+(.+)', stripped)
            if ol_match:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                if not in_ol:
                    html_parts.append('<ol>')
                    in_ol = True
                html_parts.append(f'<li>{ol_match.group(2)}</li>')
            elif ul_match:
                if in_ol:
                    html_parts.append('</ol>')
                    in_ol = False
                if not in_ul:
                    html_parts.append('<ul>')
                    in_ul = True
                html_parts.append(f'<li>{ul_match.group(1)}</li>')
            else:
                if in_ol:
                    html_parts.append('</ol>')
                    in_ol = False
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                if stripped.startswith('<p class="sub-heading">'):
                    html_parts.append(stripped)
                else:
                    html_parts.append(f'<p>{stripped}</p>')
        if in_ol: html_parts.append('</ol>')
        if in_ul: html_parts.append('</ul>')
        return '\n'.join(html_parts)

    # Build sidebar nav items and sections HTML
    nav_items = ""
    sections_html = ""
    for i, (section_key, content) in enumerate(sections.items(), 1):
        label = SECTION_LABELS.get(section_key, section_key.replace("_", " ").title())
        anchor = f"section-{section_key}"
        nav_items += f'<a href="#{anchor}" class="nav-link" data-target="{anchor}">{i}. {label}</a>\n'
        rendered = render_content(content.strip())
        sections_html += f"""
        <section id="{anchor}" class="policy-section">
            <h2>{i}. {label}</h2>
            <div class="section-content">
                {rendered}
            </div>
        </section>"""

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title} — {company_name}</title>
<style>
  *, *::before, *::after {{ box-sizing: border-box; margin: 0; padding: 0; }}

  :root {{
    --navy: #1e3a5f;
    --navy-light: #2d5490;
    --accent: #f07810;
    --text: #2d3748;
    --text-muted: #718096;
    --border: #e2e8f0;
    --bg: #f7f8fc;
    --sidebar-w: 260px;
  }}

  body {{
    font-family: Georgia, 'Times New Roman', serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.8;
    font-size: 15px;
  }}

  /* Layout */
  .layout {{ display: flex; min-height: 100vh; }}

  /* Sidebar */
  .sidebar {{
    width: var(--sidebar-w);
    flex-shrink: 0;
    background: var(--navy);
    position: fixed;
    top: 0;
    left: 0;
    height: 100vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    z-index: 100;
  }}

  .sidebar-header {{
    padding: 28px 20px 20px;
    border-bottom: 1px solid rgba(255,255,255,0.1);
  }}

  .sidebar-logo {{
    font-family: Arial, sans-serif;
    font-size: 11px;
    font-weight: 700;
    color: var(--accent);
    text-transform: uppercase;
    letter-spacing: 0.1em;
    margin-bottom: 6px;
  }}

  .sidebar-title {{
    font-family: Arial, sans-serif;
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    line-height: 1.3;
  }}

  .sidebar-date {{
    font-family: Arial, sans-serif;
    font-size: 11px;
    color: rgba(255,255,255,0.45);
    margin-top: 4px;
  }}

  .sidebar-nav {{
    padding: 12px 0;
    flex: 1;
  }}

  .nav-link {{
    display: block;
    padding: 9px 20px;
    font-family: Arial, sans-serif;
    font-size: 12.5px;
    color: rgba(255,255,255,0.6);
    text-decoration: none;
    transition: all 0.15s;
    border-left: 3px solid transparent;
    line-height: 1.4;
  }}

  .nav-link:hover {{
    color: #fff;
    background: rgba(255,255,255,0.07);
    border-left-color: var(--accent);
  }}

  .nav-link.active {{
    color: #fff;
    background: rgba(240,120,16,0.15);
    border-left-color: var(--accent);
    font-weight: 700;
  }}

  .sidebar-footer {{
    padding: 14px 20px;
    border-top: 1px solid rgba(255,255,255,0.08);
    font-family: Arial, sans-serif;
    font-size: 10.5px;
    color: rgba(255,255,255,0.3);
  }}

  /* Main content */
  .main {{
    margin-left: var(--sidebar-w);
    flex: 1;
    padding: 0 0 80px;
  }}

  .doc-header {{
    background: var(--navy);
    color: #fff;
    padding: 48px 56px 40px;
    border-bottom: 4px solid var(--accent);
  }}

  .doc-header h1 {{
    font-family: Georgia, serif;
    font-size: 32px;
    font-weight: normal;
    margin-bottom: 10px;
    letter-spacing: -0.3px;
    line-height: 1.2;
  }}

  .doc-meta {{
    font-family: Arial, sans-serif;
    font-size: 13px;
    color: rgba(255,255,255,0.6);
    display: flex;
    gap: 20px;
    flex-wrap: wrap;
  }}

  .doc-meta span {{ display: flex; align-items: center; gap: 6px; }}

  .content-area {{
    max-width: 780px;
    padding: 0 56px;
  }}

  /* Sections */
  .policy-section {{
    padding: 40px 0 0;
    border-bottom: 1px solid var(--border);
    margin-bottom: 0;
    scroll-margin-top: 24px;
  }}

  .policy-section:last-of-type {{ border-bottom: none; }}

  .policy-section h2 {{
    font-family: Arial, sans-serif;
    font-size: 17px;
    font-weight: 700;
    color: var(--navy);
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 2px solid var(--border);
    letter-spacing: -0.2px;
  }}

  .section-content p {{
    margin-bottom: 14px;
    color: #3d4a5c;
    line-height: 1.85;
  }}

  .section-content p.sub-heading {{
    font-family: Arial, sans-serif;
    font-weight: 700;
    color: var(--navy);
    font-size: 14px;
    margin-top: 20px;
    margin-bottom: 8px;
    border-left: 3px solid var(--accent);
    padding-left: 10px;
  }}

  .section-content ol {{
    margin: 12px 0 16px 20px;
  }}

  .section-content ol li {{
    margin-bottom: 10px;
    color: #3d4a5c;
    line-height: 1.75;
    padding-left: 4px;
  }}

  .section-content strong {{
    color: var(--navy);
    font-weight: 700;
  }}

  .section-content em {{
    font-style: italic;
    color: #4a5568;
  }}

  /* Table of contents count badge */
  .toc-badge {{
    display: inline-block;
    background: rgba(255,255,255,0.12);
    color: rgba(255,255,255,0.5);
    font-family: Arial, sans-serif;
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 10px;
    margin-left: 6px;
    vertical-align: middle;
  }}

  .doc-footer {{
    margin-left: var(--sidebar-w);
    background: #edf1f7;
    border-top: 1px solid var(--border);
    padding: 20px 56px;
    font-family: Arial, sans-serif;
    font-size: 12px;
    color: var(--text-muted);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }}

  /* Scroll highlight JS */
  @media print {{
    .sidebar {{ display: none; }}
    .main, .doc-footer {{ margin-left: 0; }}
    .doc-header {{ border: none; padding: 20px 0; }}
    .policy-section {{ page-break-inside: avoid; }}
  }}
</style>
</head>
<body>

<div class="layout">
  <!-- Sidebar -->
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-logo">Policy Ollama</div>
      <div class="sidebar-title">{title}</div>
      <div class="sidebar-date">{company_name} &nbsp;·&nbsp; {date_str}</div>
    </div>
    <nav class="sidebar-nav">
      <div style="padding: 8px 20px 4px; font-family: Arial, sans-serif; font-size: 10px; font-weight: 700; color: rgba(255,255,255,0.3); text-transform: uppercase; letter-spacing: 0.1em;">Sections</div>
      {nav_items}
    </nav>
    <div class="sidebar-footer">Generated by Policy Ollama</div>
  </aside>

  <!-- Main -->
  <div style="flex:1; display:flex; flex-direction:column;">
    <div class="main">
      <div class="doc-header">
        <h1>{title}</h1>
        <div class="doc-meta">
          <span>&#128194; {company_name}</span>
          <span>&#128197; Effective Date: {date_str}</span>
          <span>&#128196; {len(sections)} Sections</span>
        </div>
      </div>

      <div class="content-area">
        {sections_html}
      </div>
    </div>

    <div class="doc-footer">
      <span>{company_name} &nbsp;|&nbsp; {title}</span>
      <span>Generated by Policy Ollama &nbsp;·&nbsp; {date_str}</span>
    </div>
  </div>
</div>

<script>
  // Sidebar active link on scroll
  const sections = document.querySelectorAll('.policy-section');
  const navLinks = document.querySelectorAll('.nav-link');

  const observer = new IntersectionObserver((entries) => {{
    entries.forEach(entry => {{
      if (entry.isIntersecting) {{
        navLinks.forEach(l => l.classList.remove('active'));
        const active = document.querySelector('.nav-link[data-target="' + entry.target.id + '"]');
        if (active) {{
          active.classList.add('active');
          active.scrollIntoView({{ block: 'nearest', behavior: 'smooth' }});
        }}
      }}
    }});
  }}, {{ rootMargin: '-20% 0px -70% 0px', threshold: 0 }});

  sections.forEach(s => observer.observe(s));

  // Smooth scroll
  navLinks.forEach(link => {{
    link.addEventListener('click', (e) => {{
      e.preventDefault();
      const target = document.getElementById(link.dataset.target);
      if (target) target.scrollIntoView({{ behavior: 'smooth', block: 'start' }});
    }});
  }});
</script>
</body>
</html>"""

    path = exports_dir / f"{policy_type}_policy.html"
    path.write_text(html, encoding="utf-8")
    return path