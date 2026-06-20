import os
from typing import Any
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from app.core.config import settings

def generate_pdf_report(idea: Any) -> str:
    """
    Generates a beautifully styled production-quality PDF report for a validated startup idea.
    Saves it in settings.REPORT_DIR and returns the relative or absolute path.
    """
    import app.models.database as db_models # dynamic import to avoid circular dependencies
    
    # Setup filepath
    pdf_filename = f"idea_{idea.id}_report.pdf"
    pdf_filepath = os.path.join(settings.REPORT_DIR, pdf_filename)
    
    # Setup document
    margin = 36 # 0.5 inch margins for data density
    doc = SimpleDocTemplate(
        pdf_filepath,
        pagesize=letter,
        leftMargin=margin,
        rightMargin=margin,
        topMargin=margin,
        bottomMargin=margin
    )
    
    # Custom Palette
    c_primary = colors.HexColor("#4c1d95")     # Deep Purple
    c_secondary = colors.HexColor("#312e81")   # Deep Indigo
    c_accent = colors.HexColor("#06b6d4")      # Cyan Accent
    c_dark = colors.HexColor("#111827")        # Slate Gray
    c_light = colors.HexColor("#f9fafb")       # Light Background
    c_swot_s = colors.HexColor("#dcfce7")      # Green tint
    c_swot_w = colors.HexColor("#fee2e2")      # Red tint
    c_swot_o = colors.HexColor("#ecfeff")      # Cyan tint
    c_swot_t = colors.HexColor("#fef3c7")      # Amber tint

    # Get sample stylesheet and add customized styles
    styles = getSampleStyleSheet()
    
    # Base Body Text Style
    body_style = ParagraphStyle(
        'ReportBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=c_dark
    )
    
    body_bold = ParagraphStyle(
        'ReportBodyBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    # Titles & Headers
    title_style = ParagraphStyle(
        'ReportTitle',
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=colors.white,
        alignment=TA_CENTER
    )
    
    subtitle_style = ParagraphStyle(
        'ReportSubtitle',
        fontName='Helvetica',
        fontSize=12,
        leading=16,
        textColor=colors.white,
        alignment=TA_CENTER
    )
    
    h1_style = ParagraphStyle(
        'SectionHeader',
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=c_primary,
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )
    
    h2_style = ParagraphStyle(
        'SubSectionHeader',
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=c_secondary,
        spaceBefore=6,
        spaceAfter=4,
        keepWithNext=True
    )

    story = []
    
    # ------------------ FIRST PAGE HEADER ------------------
    header_data = [
        [Paragraph("STARTUP IDEA VALIDATOR PRO", title_style)],
        [Spacer(1, 4)],
        [Paragraph("INNOVATION ASSESSMENT & FEASIBILITY REPORT", subtitle_style)]
    ]
    header_table = Table(header_data, colWidths=[doc.width])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), c_primary),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 16),
        ('BOTTOMPADDING', (0,0), (-1,-1), 16),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 15))
    
    # ------------------ STARTUP METADATA ------------------
    meta_content = [
        [Paragraph("Startup Name:", body_bold), Paragraph(idea.title, body_style)],
        [Paragraph("Industry:", body_bold), Paragraph(idea.industry, body_style)],
        [Paragraph("Target Audience:", body_bold), Paragraph(idea.target_audience, body_style)],
        [Paragraph("Key Competitors:", body_bold), Paragraph(idea.competitors, body_style)],
        [Paragraph("Generated On:", body_bold), Paragraph(idea.created_at.strftime("%B %d, %Y"), body_style)]
    ]
    meta_table = Table(meta_content, colWidths=[110, doc.width - 110])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), c_light),
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 15))
    
    # ------------------ EXECUTIVE OVERVIEW ------------------
    story.append(Paragraph("1. Executive Summary", h1_style))
    story.append(Paragraph("<b>Problem Statement:</b>", h2_style))
    story.append(Paragraph(idea.problem_statement, body_style))
    story.append(Spacer(1, 6))
    story.append(Paragraph("<b>Solution Summary:</b>", h2_style))
    story.append(Paragraph(idea.solution_summary, body_style))
    story.append(Spacer(1, 6))
    story.append(Paragraph("<b>Description:</b>", h2_style))
    story.append(Paragraph(idea.description, body_style))
    story.append(Spacer(1, 15))
    
    # ------------------ VALIDATION SCORES ------------------
    story.append(Paragraph("2. Validation Scorecard", h1_style))
    scores = idea.validation_scores or {}
    
    # Convert scores to Table format
    score_rows = [
        [Paragraph("Metric", body_bold), Paragraph("Score (0-100)", body_bold), Paragraph("Assessment", body_bold)]
    ]
    
    def get_assessment(val):
        if val >= 80: return "Excellent"
        elif val >= 60: return "Strong"
        elif val >= 40: return "Moderate"
        else: return "High Risk / Pivot Recommended"
        
    for metric, score in scores.items():
        # format metric name nicely (e.g. innovation_score -> Innovation Score)
        m_name = metric.replace("_", " ").title()
        score_rows.append([
            Paragraph(m_name, body_style),
            Paragraph(f"{score}", body_bold),
            Paragraph(get_assessment(score), body_style)
        ])
        
    # Overall Score Row
    score_rows.append([
        Paragraph("<b>OVERALL SCORE</b>", body_bold),
        Paragraph(f"<b>{idea.overall_score:.1f}</b>", body_bold),
        Paragraph(f"<b>{get_assessment(idea.overall_score)}</b>", body_bold)
    ])
    
    score_table = Table(score_rows, colWidths=[200, 100, doc.width - 300])
    score_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor("#e0e7ff")), # Highlight overall score row
    ]))
    
    # Color header row items white
    for i in range(len(score_rows[0])):
        score_rows[0][i].style.textColor = colors.white
        
    story.append(score_table)
    story.append(Spacer(1, 15))
    
    # Page Break for clean reading
    story.append(PageBreak())
    
    # ------------------ SWOT ANALYSIS ------------------
    story.append(Paragraph("3. SWOT Analysis", h1_style))
    swot = idea.swot_analysis or {}
    
    # Format list content for SWOT
    def make_swot_list(items):
        if not items:
            return Paragraph("None identified.", body_style)
        html_list = "<br/>".join([f"• {x}" for x in items])
        return Paragraph(html_list, body_style)

    swot_data = [
        [
            Paragraph("<b>STRENGTHS (S)</b>", body_bold),
            Paragraph("<b>WEAKNESSES (W)</b>", body_bold)
        ],
        [
            make_swot_list(swot.get("strengths", [])),
            make_swot_list(swot.get("weaknesses", []))
        ],
        [
            Paragraph("<b>OPPORTUNITIES (O)</b>", body_bold),
            Paragraph("<b>THREATS (T)</b>", body_bold)
        ],
        [
            make_swot_list(swot.get("opportunities", [])),
            make_swot_list(swot.get("threats", []))
        ]
    ]
    
    swot_table = Table(swot_data, colWidths=[doc.width/2.0, doc.width/2.0])
    swot_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,0), c_swot_s),
        ('BACKGROUND', (1,0), (1,0), c_swot_w),
        ('BACKGROUND', (0,2), (0,2), c_swot_o),
        ('BACKGROUND', (1,2), (1,2), c_swot_t),
        ('GRID', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(swot_table)
    story.append(Spacer(1, 15))
    
    # ------------------ MARKET RESEARCH ------------------
    story.append(Paragraph("4. Market & Competitor Analysis", h1_style))
    mr = idea.market_research or {}
    
    mr_rows = []
    
    # Market size
    market_size_text = mr.get("market_size", "Data unavailable.")
    mr_rows.append([Paragraph("<b>Market Size & Demand:</b>", body_bold)])
    mr_rows.append([Paragraph(market_size_text, body_style)])
    mr_rows.append([Spacer(1, 4)])
    
    # Pain points
    pain_points = mr.get("target_pain_points", [])
    if isinstance(pain_points, list):
        pain_points_text = "<br/>".join([f"• {x}" for x in pain_points])
    else:
        pain_points_text = str(pain_points)
    mr_rows.append([Paragraph("<b>Target Customer Pain Points:</b>", body_bold)])
    mr_rows.append([Paragraph(pain_points_text or "None", body_style)])
    mr_rows.append([Spacer(1, 4)])
    
    # Growth Drivers & Barriers
    drivers = mr.get("growth_drivers", [])
    barriers = mr.get("barriers_to_entry", [])
    
    drivers_text = "<br/>".join([f"• {x}" for x in drivers]) if isinstance(drivers, list) else str(drivers)
    barriers_text = "<br/>".join([f"• {x}" for x in barriers]) if isinstance(barriers, list) else str(barriers)
    
    mr_cols = [
        [Paragraph("<b>Key Growth Drivers:</b>", body_bold), Spacer(1, 2), Paragraph(drivers_text or "None", body_style)],
        [Paragraph("<b>Barriers to Entry:</b>", body_bold), Spacer(1, 2), Paragraph(barriers_text or "None", body_style)]
    ]
    
    mr_cols_table = Table(mr_cols, colWidths=[doc.width/2.0, doc.width/2.0])
    mr_cols_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    
    mr_rows.append([mr_cols_table])
    
    mr_table = Table(mr_rows, colWidths=[doc.width])
    mr_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(mr_table)
    story.append(Spacer(1, 15))
    
    # ------------------ AI RECOMMENDATIONS ------------------
    story.append(Paragraph("5. AI Advisor Recommendations & Roadmap", h1_style))
    recs = idea.recommendations or {}
    
    st_recs = recs.get("short_term_steps", [])
    mt_recs = recs.get("medium_term_steps", [])
    pivots = recs.get("pivot_scenarios", [])
    
    st_text = "<br/>".join([f"• {x}" for x in st_recs]) if isinstance(st_recs, list) else str(st_recs)
    mt_text = "<br/>".join([f"• {x}" for x in mt_recs]) if isinstance(mt_recs, list) else str(mt_recs)
    pivot_text = "<br/>".join([f"• {x}" for x in pivots]) if isinstance(pivots, list) else str(pivots)
    
    rec_content = [
        [Paragraph("<b>Phase 1: Immediate Steps (0-3 Months)</b>", body_bold)],
        [Paragraph(st_text or "None identified", body_style)],
        [Spacer(1, 4)],
        [Paragraph("<b>Phase 2: Product & Market Launch (3-12 Months)</b>", body_bold)],
        [Paragraph(mt_text or "None identified", body_style)],
        [Spacer(1, 4)],
        [Paragraph("<b>Alternative Paths & Risk Mitigations (Pivots)</b>", body_bold)],
        [Paragraph(pivot_text or "None identified", body_style)]
    ]
    
    rec_table = Table(rec_content, colWidths=[doc.width])
    rec_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), c_light),
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
    ]))
    
    story.append(rec_table)
    story.append(Spacer(1, 15))
    
    # ------------------ FINAL VERDICT ------------------
    verdict = recs.get("final_verdict", "No final verdict generated.")
    
    verdict_data = [
        [Paragraph("<b>6. Final Expert Verdict</b>", h1_style)],
        [Paragraph(verdict, body_style)]
    ]
    verdict_table = Table(verdict_data, colWidths=[doc.width])
    verdict_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#fef2f2") if idea.overall_score < 60 else colors.HexColor("#f0fdf4")),
        ('GRID', (0,0), (-1,-1), 1, colors.HexColor("#fca5a5") if idea.overall_score < 60 else colors.HexColor("#86efac")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    
    story.append(KeepTogether([verdict_table]))

    # Build PDF
    doc.build(story)
    return pdf_filepath
