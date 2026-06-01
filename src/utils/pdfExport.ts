import type { AiJobSuggestionViewModel } from "../types";

let cachedRegularBase64: string | null = null;
let cachedBoldBase64: string | null = null;

const fetchFont = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch font: ${response.statusText}`);
  }
  const buffer = await response.arrayBuffer();
  const blob = new Blob([buffer]);
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      resolve(base64.split(",")[1]);
    };
    reader.readAsDataURL(blob);
  });
};

export const exportToPdfDirect = async (suggestion: AiJobSuggestionViewModel) => {
  const jsPDF = (await import("jspdf")).default;
  const title = suggestion.suggestedTitle || "Job-Draft";
  const docId = suggestion.id || "DRAFT";

  // Create jsPDF instance (A4 size: 210mm x 297mm)
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2); // 170mm

  let y = 25; // Current vertical cursor position in mm

  // Load Roboto font to support Vietnamese unicode characters natively
  let fontLoaded = false;
  try {
    if (!cachedRegularBase64) {
      cachedRegularBase64 = await fetchFont(
        "https://raw.githubusercontent.com/googlefonts/roboto/main/src/hinted/Roboto-Regular.ttf"
      );
    }
    if (!cachedBoldBase64) {
      cachedBoldBase64 = await fetchFont(
        "https://raw.githubusercontent.com/googlefonts/roboto/main/src/hinted/Roboto-Bold.ttf"
      );
    }

    doc.addFileToVFS("Roboto-Regular.ttf", cachedRegularBase64);
    doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");

    doc.addFileToVFS("Roboto-Bold.ttf", cachedBoldBase64);
    doc.addFont("Roboto-Bold.ttf", "Roboto", "bold");

    fontLoaded = true;
  } catch (err) {
    console.error("Failed to load Roboto font dynamically, falling back to Helvetica:", err);
  }

  const fontName = fontLoaded ? "Roboto" : "helvetica";

  // Helper function to check vertical space and add page if necessary
  const checkSpace = (requiredSpace: number) => {
    if (y + requiredSpace > 270) {
      doc.addPage();
      y = 25;
      return true;
    }
    return false;
  };

  // Helper to draw section headings with a professional left-bar accent
  const drawSectionHeading = (sectionTitle: string) => {
    checkSpace(18);
    
    // Left brand accent color block
    doc.setFillColor(107, 84, 251); // Brand purple (#6B54FB)
    doc.rect(margin, y - 4.5, 3.5, 5, "F");

    // Heading text
    doc.setFont(fontName, "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text(sectionTitle, margin + 6, y);

    // Thin accent bottom line across content width
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.4);
    doc.line(margin, y + 2.5, margin + contentWidth, y + 2.5);
    
    y += 10;
  };

  // --- 1. TITLE / HEADER ZONE ---
  // Category Header
  doc.setFont(fontName, "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139); // slate-500
  const catText = (suggestion.categoryName || "CHATBOT & CONVERSATIONAL AI").toUpperCase();
  doc.text(catText, margin, y);
  y += 6;

  // Main Title (Large, Bold, Brand Purple)
  doc.setFont(fontName, "bold");
  doc.setFontSize(20);
  doc.setTextColor(107, 84, 251); // #6B54FB
  const titleLines = doc.splitTextToSize(title, contentWidth);
  titleLines.forEach((line: string) => {
    doc.text(line, margin, y);
    y += 8.5;
  });
  y += 1;

  // Subtitle Metadata
  doc.setFont(fontName, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`AI-Generated Draft   •   ID: ${docId}`, margin, y);
  y += 12;


  // --- 2. GENERAL INFO TABLE ---
  drawSectionHeading("GENERAL INFO");
  
  const budgetStr = suggestion.budgetType === "FIXED" ? "Fixed Price" : "Hourly Rate";
  const budgetValue = `${suggestion.suggestedBudgetMin || 0} - ${suggestion.suggestedBudgetMax || 0} ${suggestion.currency || "USD"}`;
  const timelineStr = suggestion.suggestedTimelineDays ? `${suggestion.suggestedTimelineDays} days` : "Not specified";
  const skillsStr = (suggestion.suggestedSkills || []).join("  •  ");
  
  const skillsLines = doc.splitTextToSize(skillsStr, 115); // 115mm writable area for value column
  
  // Define rows to draw
  const rows = [
    { label: "Business Domain", value: suggestion.businessDomain || "Not specified", isSkills: false },
    { label: "Category", value: suggestion.categoryName || "Not specified", isSkills: false },
    { label: "Experience Level", value: suggestion.experienceLevel || "Not specified", isSkills: false },
    { label: "Budget", value: `${budgetStr}: ${budgetValue}`, isSkills: false },
    { label: "Timeline", value: timelineStr, isSkills: false },
    { label: "Skills Required", value: skillsStr, isSkills: true }
  ];
  
  // Calculate total table height
  let totalTableHeight = 5 * 8; // 5 normal rows, 8mm each = 40mm
  const skillsRowHeight = Math.max(8, 4 + (skillsLines.length * 5.5));
  totalTableHeight += skillsRowHeight;
  
  checkSpace(totalTableHeight + 5);
  
  // Start drawing the table
  let currentY = y;
  const col1Width = 45;
  const col2Width = contentWidth - col1Width; // 125mm
  
  rows.forEach((row) => {
    const rowHeight = row.isSkills ? skillsRowHeight : 8;
    
    // Draw cells outer border
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.3);
    
    // Col 1 Background (slate-50 / gray-50)
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, currentY, col1Width, rowHeight, "FD");
    
    // Col 2 Background (white)
    doc.setFillColor(255, 255, 255);
    doc.rect(margin + col1Width, currentY, col2Width, rowHeight, "FD");
    
    // Draw Col 1 Text (Label)
    doc.setFont(fontName, "bold");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(row.label, margin + 4, currentY + (rowHeight / 2) + 1, { baseline: "middle" });
    
    // Draw Col 2 Text (Value)
    if (row.isSkills) {
      doc.setFont(fontName, "bold");
      doc.setTextColor(107, 84, 251); // Brand purple
      let textY = currentY + 5;
      skillsLines.forEach((line: string) => {
        doc.text(line, margin + col1Width + 4, textY);
        textY += 5.5;
      });
    } else {
      doc.setFont(fontName, "normal");
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text(row.value, margin + col1Width + 4, currentY + (rowHeight / 2) + 1, { baseline: "middle" });
    }
    
    currentY += rowHeight;
  });
  
  y = currentY + 10;


  // --- 3. JOB DESCRIPTION ---
  drawSectionHeading("JOB DESCRIPTION");
  
  doc.setFont(fontName, "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85); // slate-700
  const descLines = doc.splitTextToSize(suggestion.suggestedDescription || "No description provided.", contentWidth);
  descLines.forEach((line: string) => {
    checkSpace(6);
    doc.text(line, margin, y);
    y += 5.5;
  });
  y += 8;


  // --- 4. EXPECTED OUTCOME ---
  drawSectionHeading("EXPECTED OUTCOME");
  
  doc.setFont(fontName, "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const outcomeLines = doc.splitTextToSize(suggestion.expectedOutcome || "No expected outcome provided.", contentWidth);
  outcomeLines.forEach((line: string) => {
    checkSpace(6);
    doc.text(line, margin, y);
    y += 5.5;
  });
  y += 8;


  // --- 5. MILESTONES ---
  if (suggestion.suggestedMilestones && suggestion.suggestedMilestones.length > 0) {
    drawSectionHeading("MILESTONES");

    suggestion.suggestedMilestones.forEach((m, idx) => {
      const mTitle = `${idx + 1}. ${m.title}`;
      const mMeta = `Payment: ${m.amount}%  •  Timeframe: ${m.dueDays} days`;
      const mDesc = m.description || "";
      const mCriteria = m.acceptanceCriteria ? `✓ Acceptance Criteria: ${m.acceptanceCriteria}` : "";

      const mTitleLines = doc.splitTextToSize(mTitle, 160);
      const mDescLines = mDesc ? doc.splitTextToSize(mDesc, 160) : [];
      const mCriteriaLines = mCriteria ? doc.splitTextToSize(mCriteria, 160) : [];

      // Calculate total box height dynamically
      let boxHeight = 6 + (mTitleLines.length * 5) + 5 + (mDescLines.length * 4.5) + (mCriteriaLines.length ? (4 + mCriteriaLines.length * 4.5) : 0) + 6;

      // Check space or add page
      checkSpace(boxHeight + 5);

      // Draw background
      doc.setFillColor(248, 250, 252); // slate-50
      doc.rect(margin, y, contentWidth, boxHeight, "F");

      // Draw left green accent border
      doc.setFillColor(2, 173, 84); // #02AD54
      doc.rect(margin, y, 1.5, boxHeight, "F");

      let textY = y + 5.5;

      // Render Title
      doc.setFont(fontName, "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42); // slate-900
      mTitleLines.forEach((line: string) => {
        doc.text(line, margin + 5, textY);
        textY += 5;
      });

      // Render Payment/Timeframe meta
      textY += 1;
      doc.setFont(fontName, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(107, 84, 251); // Purple
      doc.text(mMeta, margin + 5, textY);
      textY += 5;

      // Render Description
      doc.setFont(fontName, "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105); // slate-600
      mDescLines.forEach((line: string) => {
        doc.text(line, margin + 5, textY);
        textY += 4.5;
      });

      // Render Criteria
      if (mCriteria) {
        textY += 2;
        doc.setFont(fontName, "normal");
        doc.setFontSize(9);
        doc.setTextColor(2, 173, 84); // green criteria text
        mCriteriaLines.forEach((line: string) => {
          doc.text(line, margin + 5, textY);
          textY += 4.5;
        });
      }

      y += boxHeight + 4; // Space between milestones
    });
    y += 6;
  }


  // --- 6. CLARIFICATION Q&A ---
  if (suggestion.clarifyingQuestions && suggestion.clarifyingQuestions.length > 0) {
    drawSectionHeading("CLARIFICATION Q&A");

    suggestion.clarifyingQuestions.forEach((q, idx) => {
      const ans = (suggestion.clarifyingAnswers && suggestion.clarifyingAnswers[idx]) || "No answer provided.";
      const questionText = typeof q === "string" ? q : (q && q.question) || "";
      const qText = `Q${idx + 1}: ${questionText}`;
      const aText = `A: ${ans}`;

      const qLines = doc.splitTextToSize(qText, 160);
      const aLines = doc.splitTextToSize(aText, 160);

      const boxHeight = 5 + (qLines.length * 5) + 2 + (aLines.length * 4.5) + 5;

      checkSpace(boxHeight + 5);

      // Draw background panel
      doc.setFillColor(250, 250, 250); // neutral-50
      doc.rect(margin, y, contentWidth, boxHeight, "F");

      // Draw left purple accent border
      doc.setFillColor(107, 84, 251); // purple
      doc.rect(margin, y, 1.5, boxHeight, "F");

      let textY = y + 5.5;

      // Question
      doc.setFont(fontName, "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      qLines.forEach((line: string) => {
        doc.text(line, margin + 5, textY);
        textY += 5;
      });

      // Answer
      textY += 1.5;
      doc.setFont(fontName, "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      aLines.forEach((line: string) => {
        doc.text(line, margin + 5, textY);
        textY += 4.5;
      });

      y += boxHeight + 4;
    });
    y += 6;
  }


  // --- 7. RISKS & RECOMMENDATIONS ---
  if (suggestion.riskWarnings && suggestion.riskWarnings.length > 0) {
    drawSectionHeading("RISKS & RECOMMENDATIONS");

    suggestion.riskWarnings.forEach((r) => {
      const rText = `⚠  ${r}`;
      const rLines = doc.splitTextToSize(rText, 160);
      const boxHeight = 5 + (rLines.length * 5) + 5;

      checkSpace(boxHeight + 5);

      // Draw background panel
      doc.setFillColor(255, 253, 249); // amber-50
      doc.rect(margin, y, contentWidth, boxHeight, "F");

      // Draw left orange accent border
      doc.setFillColor(254, 128, 83); // orange
      doc.rect(margin, y, 1.5, boxHeight, "F");

      let textY = y + 5.5;
      doc.setFont(fontName, "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      rLines.forEach((line: string) => {
        doc.text(line, margin + 5, textY);
        textY += 5;
      });

      y += boxHeight + 4;
    });
  }

  // --- 8. PAGE NUMBERING & HEADER/FOOTER DECORATION ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    
    // Header text
    doc.setFont(fontName, "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text("AIVORA", margin, 12);

    doc.setFont(fontName, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text("Job Post Draft", margin + contentWidth, 12, { align: "right" });
    
    // Header line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.3);
    doc.line(margin, 15, margin + contentWidth, 15);

    // Footer line and text
    doc.line(margin, 280, margin + contentWidth, 280);
    
    doc.setFont(fontName, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`ID: ${docId}   •   AI-Generated Draft`, margin, 286);
    doc.text(`Page ${i}`, margin + contentWidth, 286, { align: "right" });
  }

  // Save the PDF
  const filename = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-draft.pdf`;
  doc.save(filename);
};
