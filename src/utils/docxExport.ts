import type { AiJobSuggestionViewModel } from "../types";

export const exportToDocx = async (suggestion: AiJobSuggestionViewModel) => {
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle } = await import("docx");
  const title = suggestion.suggestedTitle || "Job-Draft";
  const docId = suggestion.id || "DRAFT";

  // Margins & Cell styling helper
  const cellMargins = {
    top: 140, // Twips (approx 10pt)
    bottom: 140,
    left: 180, // approx 12pt
    right: 180,
  };

  const lightBorder = {
    style: BorderStyle.SINGLE,
    size: 4, // 0.5 pt
    color: "E2E8F0",
  };

  const noBorder = { style: BorderStyle.NONE };

  // 1. Category header (small, muted, bold)
  const categoryHeader = new Paragraph({
    spacing: { before: 200, after: 100 },
    children: [
      new TextRun({
        text: (suggestion.categoryName || "CHATBOT & CONVERSATIONAL AI").toUpperCase(),
        size: 18, // 9pt
        color: "64748B",
        bold: true,
        font: "Segoe UI",
      }),
    ],
  });

  // 2. Title (large, bold, primary purple)
  const mainTitle = new Paragraph({
    spacing: { before: 100, after: 100 },
    children: [
      new TextRun({
        text: title,
        size: 52, // 26pt
        color: "6B54FB",
        bold: true,
        font: "Segoe UI",
      }),
    ],
  });

  // 3. Subtitle / Meta info
  const subtitle = new Paragraph({
    spacing: { before: 100, after: 400 },
    children: [
      new TextRun({
        text: `AI-Generated Draft  •  ID: ${docId}`,
        size: 20, // 10pt
        color: "94A3B8",
        italics: true,
        font: "Segoe UI",
      }),
    ],
  });

  // Helper for Section Headings
  const createSectionHeader = (iconAndTitle: string) => {
    return new Paragraph({
      spacing: { before: 400, after: 200 },
      children: [
        new TextRun({
          text: iconAndTitle,
          size: 28, // 14pt
          bold: true,
          color: "0F172A",
          font: "Segoe UI",
        }),
      ],
    });
  };

  // --- GENERAL INFO TABLE ---
  const generalInfoTable = new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    rows: [
      // Business Domain
      new TableRow({
        children: [
          new TableCell({
            width: { size: 30, type: WidthType.PERCENTAGE },
            shading: { fill: "F8FAF0" },
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Business Domain", bold: true, size: 22, color: "475569", font: "Segoe UI" })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 70, type: WidthType.PERCENTAGE },
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: suggestion.businessDomain || "Not specified", size: 22, color: "1E293B", font: "Segoe UI" })],
              }),
            ],
          }),
        ],
      }),
      // Category
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: "F8FAF0" },
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Category", bold: true, size: 22, color: "475569", font: "Segoe UI" })],
              }),
            ],
          }),
          new TableCell({
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: suggestion.categoryName || "Not specified", size: 22, color: "1E293B", font: "Segoe UI" })],
              }),
            ],
          }),
        ],
      }),
      // Experience Level
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: "F8FAF0" },
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Experience Level", bold: true, size: 22, color: "475569", font: "Segoe UI" })],
              }),
            ],
          }),
          new TableCell({
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: suggestion.experienceLevel || "Not specified", size: 22, color: "1E293B", font: "Segoe UI" })],
              }),
            ],
          }),
        ],
      }),
      // Budget
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: "F8FAF0" },
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Budget", bold: true, size: 22, color: "475569", font: "Segoe UI" })],
              }),
            ],
          }),
          new TableCell({
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [
                  new TextRun({ 
                    text: suggestion.budgetType === "FIXED" ? "Fixed Price: " : "Hourly Rate: ", 
                    bold: true,
                    size: 22, 
                    color: "1E293B", 
                    font: "Segoe UI" 
                  }),
                  new TextRun({ 
                    text: `${suggestion.suggestedBudgetMin} - ${suggestion.suggestedBudgetMax} ${suggestion.currency}`, 
                    size: 22, 
                    color: "1E293B", 
                    font: "Segoe UI" 
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      // Timeline
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: "F8FAF0" },
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Timeline", bold: true, size: 22, color: "475569", font: "Segoe UI" })],
              }),
            ],
          }),
          new TableCell({
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: suggestion.suggestedTimelineDays ? `${suggestion.suggestedTimelineDays} days` : "Not specified", size: 22, color: "1E293B", font: "Segoe UI" })],
              }),
            ],
          }),
        ],
      }),
      // Skills Required
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: "F8FAF0" },
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Skills Required", bold: true, size: 22, color: "475569", font: "Segoe UI" })],
              }),
            ],
          }),
          new TableCell({
            margins: cellMargins,
            borders: { top: lightBorder, bottom: lightBorder, left: lightBorder, right: lightBorder },
            children: [
              new Paragraph({
                children: [
                  new TextRun({ 
                    text: (suggestion.suggestedSkills || []).join("  •  "), 
                    size: 22, 
                    color: "6B54FB", 
                    bold: true,
                    font: "Segoe UI" 
                  })
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const children: any[] = [
    categoryHeader,
    mainTitle,
    subtitle,
    createSectionHeader("📋 GENERAL INFO"),
    generalInfoTable,
    createSectionHeader("📝 JOB DESCRIPTION"),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: suggestion.suggestedDescription || "No description provided.",
          size: 22,
          color: "1E293B",
          font: "Segoe UI",
        }),
      ],
    }),
    createSectionHeader("🎯 EXPECTED OUTCOME"),
    new Paragraph({
      spacing: { after: 300 },
      children: [
        new TextRun({
          text: suggestion.expectedOutcome || "No expected outcome provided.",
          size: 22,
          color: "1E293B",
          font: "Segoe UI",
        }),
      ],
    }),
    createSectionHeader("🗓️ MILESTONES"),
  ];

  // Render Milestones as styled callouts
  (suggestion.suggestedMilestones || []).forEach((m, idx) => {
    const milestoneTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: {
                left: { style: BorderStyle.SINGLE, size: 24, color: "02AD54" }, // 3pt green border
                top: noBorder, right: noBorder, bottom: noBorder
              },
              shading: { fill: "F8FAFC" },
              margins: { top: 180, bottom: 180, left: 240, right: 180 },
              children: [
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({ text: `${idx + 1}. ${m.title}`, bold: true, size: 24, color: "0F172A", font: "Segoe UI" })
                  ]
                }),
                new Paragraph({
                  spacing: { after: 120 },
                  children: [
                    new TextRun({ text: `Payment: ${m.amount}%  •  Timeline: ${m.dueDays} days`, bold: true, size: 20, color: "6B54FB", font: "Segoe UI" })
                  ]
                }),
                ...(m.description ? [
                  new Paragraph({
                    spacing: { after: 100 },
                    children: [
                      new TextRun({ text: m.description, size: 22, color: "475569", font: "Segoe UI" })
                    ]
                  })
                ] : []),
                ...(m.acceptanceCriteria ? [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "✓ Acceptance Criteria: ", bold: true, color: "02AD54", size: 20, font: "Segoe UI" }),
                      new TextRun({ text: m.acceptanceCriteria, size: 20, color: "475569", font: "Segoe UI" })
                    ]
                  })
                ] : [])
              ]
            })
          ]
        })
      ]
    });
    
    children.push(milestoneTable);
    children.push(new Paragraph({ spacing: { before: 150, after: 150 } })); // Spacer
  });

  // Clarification Questions & Answers
  children.push(createSectionHeader("❓ CLARIFICATION QUESTIONS & ANSWERS"));
  (suggestion.clarifyingQuestions || []).forEach((q, idx) => {
    const ans = (suggestion.clarifyingAnswers && suggestion.clarifyingAnswers[idx]) || "No answer provided.";
    const qnaTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: {
                left: { style: BorderStyle.SINGLE, size: 24, color: "6B54FB" }, // 3pt purple border
                top: noBorder, right: noBorder, bottom: noBorder
              },
              shading: { fill: "F9FAFB" },
              margins: { top: 160, bottom: 160, left: 240, right: 180 },
              children: [
                new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: `Q${idx + 1}: `, bold: true, size: 22, color: "6B54FB", font: "Segoe UI" }),
                    new TextRun({ text: typeof q === "string" ? q : (q && q.question) || "", bold: true, size: 22, color: "0F172A", font: "Segoe UI" })
                  ]
                }),
                new Paragraph({
                  children: [
                    new TextRun({ text: "A: ", bold: true, size: 22, color: "475569", font: "Segoe UI" }),
                    new TextRun({ text: ans, size: 22, color: "475569", font: "Segoe UI" })
                  ]
                })
              ]
            })
          ]
        })
      ]
    });

    children.push(qnaTable);
    children.push(new Paragraph({ spacing: { before: 120, after: 120 } }));
  });

  // Risks & Recommendations
  children.push(createSectionHeader("⚠️ RISKS & RECOMMENDATIONS"));
  (suggestion.riskWarnings || []).forEach((r) => {
    const riskTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: {
                left: { style: BorderStyle.SINGLE, size: 24, color: "FE8053" }, // 3pt orange border
                top: noBorder, right: noBorder, bottom: noBorder
              },
              shading: { fill: "FFFDF9" },
              margins: { top: 140, bottom: 140, left: 240, right: 180 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: "⚠️  ", size: 22, font: "Segoe UI" }),
                    new TextRun({ text: r, size: 22, color: "475569", font: "Segoe UI" })
                  ]
                })
              ]
            })
          ]
        })
      ]
    });

    children.push(riskTable);
    children.push(new Paragraph({ spacing: { before: 100, after: 100 } }));
  });

  // Compile Document
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: children,
      },
    ],
  });

  // Packer to Blob & Download
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-draft.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
