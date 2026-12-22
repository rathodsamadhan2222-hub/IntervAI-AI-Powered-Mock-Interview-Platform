import io
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.enums import TA_CENTER, TA_LEFT


def generate_pdf_report(session, score, questions_data: list) -> bytes:
    """Generate a PDF interview report and return bytes."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2*cm,
        bottomMargin=2*cm,
    )

    styles = getSampleStyleSheet()
    primary = colors.HexColor("#3525cd")
    light_bg = colors.HexColor("#f2f3ff")

    title_style = ParagraphStyle("Title", parent=styles["Title"], textColor=primary, fontSize=22, spaceAfter=6)
    h2_style = ParagraphStyle("H2", parent=styles["Heading2"], textColor=primary, fontSize=13, spaceBefore=14, spaceAfter=6)
    body_style = ParagraphStyle("Body", parent=styles["Normal"], fontSize=10, leading=15, spaceAfter=4)
    label_style = ParagraphStyle("Label", parent=styles["Normal"], fontSize=9, textColor=colors.gray)
    q_style = ParagraphStyle("Q", parent=styles["Normal"], fontSize=10, leading=14, textColor=colors.HexColor("#131b2e"), fontName="Helvetica-Bold")
    a_style = ParagraphStyle("A", parent=styles["Normal"], fontSize=10, leading=14, leftIndent=12)

    story = []

    # Header
    story.append(Paragraph("IntervAI", title_style))
    story.append(Paragraph("AI Mock Interview Report", ParagraphStyle("Sub", parent=styles["Normal"], textColor=colors.gray, fontSize=12)))
    story.append(Spacer(1, 0.3*cm))
    story.append(HRFlowable(width="100%", thickness=1, color=primary))
    story.append(Spacer(1, 0.4*cm))

    # Session info table
    date_str = session.started_at.strftime("%d %B %Y, %I:%M %p") if session.started_at else "—"
    info_data = [
        ["Domain", session.domain.upper(), "Difficulty", session.difficulty.capitalize()],
        ["Questions", str(session.question_count), "Date", date_str],
        ["Status", session.status.capitalize(), "Session ID", f"#{session.id}"],
    ]
    info_table = Table(info_data, colWidths=[3*cm, 6*cm, 3*cm, 6*cm])
    info_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), light_bg),
        ("BACKGROUND", (2, 0), (2, -1), light_bg),
        ("TEXTCOLOR", (0, 0), (0, -1), primary),
        ("TEXTCOLOR", (2, 0), (2, -1), primary),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, colors.HexColor("#fafbff")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e0e0e0")),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 0.5*cm))

    # Overall scores
    if score:
        story.append(Paragraph("Performance Summary", h2_style))
        score_data = [
            ["Dimension", "Score", "Dimension", "Score"],
            ["Technical Accuracy", f"{score.technical:.1f}/10", "Communication", f"{score.communication:.1f}/10"],
            ["Confidence", f"{score.confidence:.1f}/10", "Relevance", f"{score.relevance:.1f}/10"],
            ["Answer Structure", f"{score.structure:.1f}/10", "OVERALL", f"{score.overall:.1f}/10"],
        ]
        score_table = Table(score_data, colWidths=[5*cm, 4*cm, 5*cm, 4*cm])
        score_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), primary),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("BACKGROUND", (-2, -1), (-1, -1), colors.HexColor("#e8e6ff")),
            ("FONTNAME", (-2, -1), (-1, -1), "Helvetica-Bold"),
            ("TEXTCOLOR", (-1, -1), (-1, -1), primary),
            ("FONTSIZE", (-1, -1), (-1, -1), 12),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8f8ff")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e0e0e0")),
            ("ALIGN", (1, 0), (1, -1), "CENTER"),
            ("ALIGN", (3, 0), (3, -1), "CENTER"),
            ("PADDING", (0, 0), (-1, -1), 7),
        ]))
        story.append(score_table)

        if score.ai_feedback:
            story.append(Spacer(1, 0.3*cm))
            story.append(Paragraph("AI Feedback", ParagraphStyle("FBLabel", parent=styles["Normal"], textColor=primary, fontName="Helvetica-Bold", fontSize=10)))
            story.append(Paragraph(score.ai_feedback, body_style))
        story.append(Spacer(1, 0.4*cm))

    # Q&A Transcript
    if questions_data:
        story.append(Paragraph("Full Transcript", h2_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#dae2fd")))
        story.append(Spacer(1, 0.2*cm))

        for i, item in enumerate(questions_data, 1):
            story.append(Paragraph(f"Q{i}. {item['question_text']}", q_style))
            answer_text = item.get("transcript") or "No answer recorded."
            story.append(Paragraph(f"Answer: {answer_text}", a_style))
            if item.get("ai_feedback"):
                story.append(Paragraph(
                    f"AI: {item['ai_feedback']}",
                    ParagraphStyle("AIF", parent=styles["Normal"], fontSize=9, textColor=colors.HexColor("#3525cd"), leftIndent=12, spaceBefore=2)
                ))
            story.append(Spacer(1, 0.25*cm))

    # Footer
    story.append(Spacer(1, 0.5*cm))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#dae2fd")))
    story.append(Paragraph(
        f"Generated by IntervAI · {datetime.utcnow().strftime('%d %B %Y')}",
        ParagraphStyle("Footer", parent=styles["Normal"], fontSize=8, textColor=colors.gray, alignment=TA_CENTER)
    ))

    doc.build(story)
    return buffer.getvalue()
