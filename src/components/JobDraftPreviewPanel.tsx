import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ChevronDown,
  ChevronUp,
  Edit2,
  FileText,
  AlertTriangle,
  HelpCircle,
  ArrowRight,
  Check,
  FileDown,
} from "lucide-react";
import { exportToDocx } from "../utils/docxExport";
import { exportToPdfDirect } from "../utils/pdfExport";
import type { AiJobSuggestionViewModel, AiJobAssistantPageState, PreviewSectionKey } from "../types";

interface JobDraftPreviewPanelProps {
  suggestion: AiJobSuggestionViewModel | null;
  pageState: AiJobAssistantPageState;
  expandedSections: PreviewSectionKey[];
  toggleSection: (section: PreviewSectionKey) => void;
  changedSections: PreviewSectionKey[];
  onOpenDrawer: (drawer: "originalInput" | "aiReviewNotes" | "milestones") => void;
  onAcceptDraft: () => void;
  onPublishJob: () => void;
  onSaveDraft: () => void;
}

export const JobDraftPreviewPanel: React.FC<JobDraftPreviewPanelProps> = ({
  suggestion,
  pageState,
  expandedSections,
  toggleSection,
  changedSections,
  onOpenDrawer,
  onAcceptDraft,
  onPublishJob,
  onSaveDraft
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsExportDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const exportToWord = () => {
    if (!suggestion) return;
    exportToDocx(suggestion);
    setIsExportDropdownOpen(false);
  };

  const exportToPdf = async () => {
    if (!suggestion) return;
    await exportToPdfDirect(suggestion);
    setIsExportDropdownOpen(false);
  };


  const isSectionExpanded = (section: PreviewSectionKey) => expandedSections.includes(section);
  const isSectionChanged = (section: PreviewSectionKey) => changedSections.includes(section);

  // Status mapping
  const isGenerating = pageState === "GENERATING" || pageState === "REFINING";
  const hasSuggestion = suggestion !== null;
  const isAccepted = pageState === "DRAFT_CREATED" || pageState === "PUBLISHING" || pageState === "PUBLISHED";
  const isPublished = pageState === "PUBLISHED";

  // Dynamic status text for bottom controls
  const getStatusText = () => {
    if (isPublished) return { status: "OPEN", desc: "Job hiển thị với Expert" };
    if (isAccepted) return { status: "DRAFT", desc: "Job draft đã được tạo" };
    if (hasSuggestion) return { status: "AI Suggestion", desc: "Chưa tạo job draft" };
    return { status: "Trống", desc: "Chưa nhập yêu cầu" };
  };

  const statusInfo = getStatusText();

  // Animation variants
  const sectionVariants = {
    initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 },
    animate: shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: 0.15 } }
  };

  const changedSectionHighlight = {
    initial: shouldReduceMotion ? {} : { backgroundColor: "rgba(99, 102, 241, 0.12)", borderColor: "rgba(99, 102, 241, 0.5)" },
    animate: { backgroundColor: "rgba(255, 255, 255, 1)", borderColor: "rgba(228, 231, 236, 1)" },
    transition: { duration: 1.5, ease: "easeOut" as const }
  };

  const accordionVariants = {
    collapsed: { height: 0, opacity: 0, overflow: "hidden" },
    expanded: { height: "auto", opacity: 1, overflow: "visible" }
  };

  // Skeleton loading view
  const renderSkeleton = () => (
    <div className="space-y-4 animate-pulse select-none">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white border border-brand-border rounded-xl p-5 space-y-3">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 rounded-full bg-slate-200"></div>
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
          </div>
          <div className="space-y-2">
            <div className="h-3 bg-slate-200 rounded w-3/4"></div>
            <div className="h-3 bg-slate-200 rounded w-1/2"></div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-brand-bg-app h-[calc(100vh-4rem)] overflow-hidden relative border-r border-brand-border">
      {/* Panel Top Header Bar */}
      <div className="p-4 bg-white border-b border-brand-border flex items-center justify-between shadow-sm select-none">
        <div className="flex items-center space-x-3">
          <h2 className="font-bold text-lg text-brand-text-primary flex items-center gap-2">
            <span className="w-5 h-5 rounded-md bg-brand-primary text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
              1
            </span>
            Job Draft Preview
          </h2>
          {hasSuggestion && (
            <>
              <span className="bg-brand-success-bg text-[#02AD54] text-[10px] font-bold px-2 py-0.5 rounded-full border border-green-200 shadow-sm leading-none">
                AI Generated
              </span>
              <span className="bg-slate-100 text-brand-text-muted text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-200 shadow-sm leading-none">
                Draft
              </span>
            </>
          )}
        </div>
        
        {hasSuggestion && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
              className="flex items-center space-x-1.5 bg-white hover:bg-slate-50 border border-brand-border rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary shadow-sm active:scale-95 transition-all"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Export</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            
            {isExportDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-brand-border rounded-xl shadow-lg py-1.5 z-50">
                <button
                  onClick={exportToWord}
                  className="w-full flex items-center space-x-2.5 px-4 py-2 text-left text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary hover:bg-slate-50 transition-colors"
                >
                  <FileText className="w-4 h-4 text-blue-500" />
                  <span>Export to Word (.docx)</span>
                </button>
                <button
                  onClick={exportToPdf}
                  className="w-full flex items-center space-x-2.5 px-4 py-2 text-left text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary hover:bg-slate-50 transition-colors"
                >
                  <FileText className="w-4 h-4 text-red-500" />
                  <span>Export to PDF (.pdf)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sub-bar Metadata info */}
      {hasSuggestion && (
        <div className="px-6 py-2 border-b border-brand-border bg-slate-50 flex justify-between text-[11px] font-semibold text-brand-text-light select-none">
          <span className="text-brand-primary">✨ Nguồn dữ liệu: AI Suggestion</span>
          <div className="flex space-x-4">
            <span>ID: {suggestion.id}</span>
            <span>Tạo lúc: {suggestion.createdAt}</span>
          </div>
        </div>
      )}

      {/* Main content scroll area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {pageState === "EMPTY" && (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 select-none">
            <div className="w-16 h-16 rounded-full bg-slate-100 border border-brand-border flex items-center justify-center text-slate-400 mb-4 shadow-inner">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-sm text-brand-text-primary">No draft yet</h3>
            <p className="text-xs text-brand-text-muted mt-1.5 max-w-[280px] leading-relaxed">
              Start a conversation on the left panel, and the assistant will build a structured job post here.
            </p>
            <div className="mt-6 border border-slate-200 border-dashed rounded-xl p-4 w-full max-w-[320px] text-left text-xs bg-white space-y-2">
              <span className="font-semibold text-brand-text-primary">What AI will prepare:</span>
              <ul className="space-y-1.5 text-brand-text-muted list-disc list-inside">
                <li>Job summary description</li>
                <li>Scope, budget, and timeline details</li>
                <li>Clarifications & risk review notes</li>
                <li>Suggested milestone deliverables</li>
              </ul>
            </div>
          </div>
        )}

        {isGenerating && suggestion === null ? (
          renderSkeleton()
        ) : (
          hasSuggestion && (
            <div className="space-y-4">
              {/* GROUP 1: Job Summary */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("jobSummary") ? "initial" : "animate"}
                custom={isSectionChanged("jobSummary")}
                {...(isSectionChanged("jobSummary") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <div
                  onClick={() => toggleSection("jobSummary")}
                  className="p-4 flex items-center justify-between cursor-pointer border-b border-brand-border select-none"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center shadow-inner">
                      1
                    </span>
                    <span className="font-bold text-sm text-brand-text-primary">Thông tin chính</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Edit2 className="w-3.5 h-3.5 text-brand-text-light hover:text-brand-text-muted transition-colors cursor-pointer" />
                    {isSectionExpanded("jobSummary") ? (
                      <ChevronUp className="w-4 h-4 text-brand-text-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-brand-text-muted" />
                    )}
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isSectionExpanded("jobSummary") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" as const }}
                    >
                      <div className="p-5 space-y-4 text-xs select-none">
                        <div>
                          <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Title</span>
                          <h4 className="font-bold text-sm text-brand-text-primary">{suggestion.suggestedTitle}</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4 border-t border-brand-border pt-4">
                          <div>
                            <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Business Domain</span>
                            <span className="font-semibold text-brand-text-primary text-[11px]">{suggestion.businessDomain || "Not specified"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Category</span>
                            <span className="font-semibold text-brand-text-primary text-[11px]">{suggestion.categoryName || "Not specified"}</span>
                          </div>
                        </div>
                        <div className="border-t border-brand-border pt-4">
                          <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Expected Outcome</span>
                          <p className="text-brand-text-muted text-[11px] leading-relaxed">{suggestion.expectedOutcome}</p>
                        </div>
                        <div className="border-t border-brand-border pt-3 flex justify-start">
                          <button
                            onClick={() => onOpenDrawer("originalInput")}
                            className="text-brand-primary hover:text-brand-accent-purple font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <span>View original input</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* GROUP 2: Mô tả yêu cầu (We merge group 2 into Summary or display as a separate collapsible - let's make it collapsed by default or merged) */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("jobSummary") ? "initial" : "animate"}
                {...(isSectionChanged("jobSummary") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm overflow-hidden"
              >
                <div
                  onClick={() => toggleSection("jobSummary")}
                  className="p-4 flex items-center justify-between cursor-pointer border-b border-brand-border select-none"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center shadow-inner">
                      2
                    </span>
                    <span className="font-bold text-sm text-brand-text-primary">Mô tả yêu cầu</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Edit2 className="w-3.5 h-3.5 text-brand-text-light hover:text-brand-text-muted transition-colors cursor-pointer" />
                    {isSectionExpanded("jobSummary") ? (
                      <ChevronUp className="w-4 h-4 text-brand-text-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-brand-text-muted" />
                    )}
                  </div>
                </div>

                <AnimatePresence>
                  {isSectionExpanded("jobSummary") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" as const }}
                    >
                      <div className="p-5 space-y-4 text-xs select-none">
                        <div>
                          <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Original Description</span>
                          <p className="text-brand-text-muted text-[11px] leading-relaxed italic">"{suggestion.rawInput}"</p>
                        </div>
                        <div className="border-t border-brand-border pt-4">
                          <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Official Description</span>
                          <p className="text-brand-text-muted text-[11px] leading-relaxed whitespace-pre-line">{suggestion.suggestedDescription}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* GROUP 3: Scope & Delivery */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("scopeDelivery") ? "initial" : "animate"}
                {...(isSectionChanged("scopeDelivery") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <div
                  onClick={() => toggleSection("scopeDelivery")}
                  className="p-4 flex items-center justify-between cursor-pointer border-b border-brand-border select-none"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center shadow-inner">
                      3
                    </span>
                    <span className="font-bold text-sm text-brand-text-primary">Phạm vi & Ngân sách</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Edit2 className="w-3.5 h-3.5 text-brand-text-light hover:text-brand-text-muted" />
                    {isSectionExpanded("scopeDelivery") ? (
                      <ChevronUp className="w-4 h-4 text-brand-text-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-brand-text-muted" />
                    )}
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isSectionExpanded("scopeDelivery") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" as const }}
                    >
                      <div className="p-5 space-y-4 text-xs select-none">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Budget Type</span>
                            <span className="inline-flex bg-brand-success-bg text-[#15803D] text-[10px] font-bold px-2 py-0.5 rounded-full border border-green-200 mt-0.5">
                              {suggestion.budgetType === "FIXED" ? "Fixed Price" : "Hourly"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Budget Range</span>
                            <span className="font-bold text-brand-text-primary text-[13px]">
                              {suggestion.currency === "VND" ? "" : suggestion.currency === "EUR" ? "€" : "$"}{suggestion.suggestedBudgetMin?.toLocaleString()} - {suggestion.currency === "VND" ? "" : suggestion.currency === "EUR" ? "€" : "$"}{suggestion.suggestedBudgetMax?.toLocaleString()}{suggestion.currency === "VND" ? "đ" : ""} {suggestion.currency}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 border-t border-brand-border pt-4">
                          <div>
                            <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Timeline</span>
                            <span className="inline-flex bg-[#E7E6FD] text-brand-primary text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#D5DCFD] mt-0.5">
                              {suggestion.suggestedTimelineDays} days / MVP
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">Experience Level</span>
                            <span className="font-semibold text-brand-text-primary text-[11px]">{suggestion.experienceLevel}</span>
                          </div>
                        </div>

                        <div className="border-t border-brand-border pt-4">
                          <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1.5">Required Skills</span>
                          <div className="flex flex-wrap gap-1.5">
                            {suggestion.suggestedSkills.map((sk) => (
                              <span
                                key={sk}
                                className="bg-[#EEF1FE] text-brand-primary text-[10px] font-bold px-2 py-0.5 rounded border border-[#C5D0FC]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* GROUP 3 (in V4 spec count): AI Review Notes */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("aiReviewNotes") ? "initial" : "animate"}
                {...(isSectionChanged("aiReviewNotes") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <div
                  onClick={() => toggleSection("aiReviewNotes")}
                  className="p-4 flex items-center justify-between cursor-pointer border-b border-brand-border select-none"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center shadow-inner">
                      4
                    </span>
                    <span className="font-bold text-sm text-brand-text-primary">Ý kiến đánh giá từ AI</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <span className="text-[10px] bg-red-50 text-red-500 font-bold px-2 py-0.5 rounded-full border border-red-200 leading-none">
                      {suggestion.clarifyingQuestions.length + suggestion.riskWarnings.length} alerts
                    </span>
                    {isSectionExpanded("aiReviewNotes") ? (
                      <ChevronUp className="w-4 h-4 text-brand-text-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-brand-text-muted" />
                    )}
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isSectionExpanded("aiReviewNotes") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" as const }}
                    >
                      <div className="p-5 space-y-4 text-xs select-none">
                        <div className="flex items-start space-x-3 bg-indigo-50/50 border border-brand-border rounded-lg p-3">
                          <HelpCircle className="w-4 h-4 text-brand-primary flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-brand-text-primary block">Clarifying Questions</span>
                            <span className="text-brand-text-muted mt-0.5 block">{suggestion.clarifyingQuestions.length} câu hỏi cần làm rõ chi tiết.</span>
                          </div>
                        </div>

                        <div className="flex items-start space-x-3 bg-[#FFF8E6] border border-[#FEB923]/30 rounded-lg p-3">
                          <AlertTriangle className="w-4 h-4 text-brand-warning-text flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-brand-text-primary block">Risks & Warnings</span>
                            <span className="text-brand-text-muted mt-0.5 block">{suggestion.riskWarnings.length} lưu ý về rủi ro scope & budget.</span>
                          </div>
                        </div>

                        <div className="flex justify-start border-t border-brand-border pt-3">
                          <button
                            onClick={() => onOpenDrawer("aiReviewNotes")}
                            className="text-brand-primary hover:text-brand-accent-purple font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <span>View details & clarify</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* GROUP 4: Suggested Milestones */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("suggestedMilestones") ? "initial" : "animate"}
                {...(isSectionChanged("suggestedMilestones") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <div
                  onClick={() => toggleSection("suggestedMilestones")}
                  className="p-4 flex items-center justify-between cursor-pointer border-b border-brand-border select-none"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center shadow-inner">
                      5
                    </span>
                    <span className="font-bold text-sm text-brand-text-primary">Milestones đề xuất</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <span className="text-[10px] bg-green-50 text-brand-cta font-bold px-2 py-0.5 rounded-full border border-green-200 leading-none">
                      {suggestion.suggestedMilestones.length} steps • 100%
                    </span>
                    {isSectionExpanded("suggestedMilestones") ? (
                      <ChevronUp className="w-4 h-4 text-brand-text-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-brand-text-muted" />
                    )}
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isSectionExpanded("suggestedMilestones") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" as const }}
                    >
                      <div className="p-5 space-y-4 text-xs select-none">
                        <div className="space-y-3">
                          {suggestion.suggestedMilestones.map((m, idx) => (
                            <div key={idx} className="flex justify-between items-center bg-slate-50 border border-brand-border rounded-lg p-2.5">
                              <div>
                                <span className="font-semibold text-brand-text-primary block">{idx+1}. {m.title}</span>
                                {m.description && <span className="text-[10px] text-brand-text-light mt-0.5 block">{m.description}</span>}
                              </div>
                              <div className="text-right flex-shrink-0">
                                <span className="text-[11px] font-bold text-brand-primary block">{m.amount}%</span>
                                <span className="text-[9px] text-brand-text-light block">{m.dueDays} ngày</span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-start border-t border-brand-border pt-3">
                          <button
                            onClick={() => onOpenDrawer("milestones")}
                            className="text-brand-primary hover:text-brand-accent-purple font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <span>Expand milestones</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          )
        )}
      </div>

      {/* Footer Bottom Control panel */}
      <div className="p-4 bg-white border-t border-brand-border flex flex-col gap-3 shadow-lg select-none">
        {/* State text & CTA actions buttons */}
        <div className="flex items-center justify-between">
          <div className="text-left">
            <span className="text-[10px] text-brand-text-light uppercase tracking-wider block font-semibold">Trạng thái</span>
            <div className="flex items-center space-x-1.5 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${isPublished ? "bg-purple-500" : isAccepted ? "bg-blue-500" : hasSuggestion ? "bg-amber-500" : "bg-slate-300"}`}></span>
              <span className="font-bold text-xs text-brand-text-primary">{statusInfo.status}</span>
              <span className="text-[10px] text-brand-text-muted">• {statusInfo.desc}</span>
            </div>
          </div>

          <div className="flex space-x-2.5">
            {/* Save Draft */}
            <button
              onClick={onSaveDraft}
              disabled={!hasSuggestion || isAccepted || isPublished || isGenerating}
              className={`border border-brand-border hover:bg-slate-50 text-xs font-semibold px-4 py-2 rounded-lg transition-all active:scale-95 shadow-sm ${
                !hasSuggestion || isAccepted || isPublished || isGenerating
                  ? "opacity-40 cursor-not-allowed active:scale-100"
                  : "text-brand-text-muted cursor-pointer"
              }`}
            >
              Save Draft
            </button>

            {/* Accept Draft */}
            <button
              onClick={onAcceptDraft}
              disabled={!hasSuggestion || isAccepted || isPublished || isGenerating}
              className={`border text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-sm active:scale-95 ${
                !hasSuggestion || isAccepted || isPublished || isGenerating
                  ? "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed active:scale-100"
                  : "border-brand-primary text-brand-primary hover:bg-[#E7E6FD] hover:border-brand-primary cursor-pointer"
              }`}
            >
              {isAccepted ? "Accepted" : "Accept Draft"}
            </button>

            {/* Publish Job (Purple gradient) */}
            <button
              onClick={onPublishJob}
              disabled={!isAccepted || isPublished || isGenerating}
              className={`text-white text-xs font-bold px-5 py-2 rounded-lg transition-all shadow-sm flex items-center space-x-1.5 ${
                !isAccepted || isPublished || isGenerating
                  ? "bg-slate-300 cursor-not-allowed opacity-50"
                  : "bg-gradient-to-r from-brand-accent-purple to-brand-primary hover:from-indigo-600 hover:to-indigo-500 active:scale-95 hover:scale-[1.02]"
              }`}
            >
              <span>🚀 {isPublished ? "Published" : "Publish Job"}</span>
            </button>
          </div>
        </div>

        {/* Workflow progress Stepper */}
        <div className="border-t border-brand-border pt-3.5">
          <div className="flex items-center justify-between text-xs px-2">
            {[
              { key: "AI_DRAFT", label: "Bản nháp AI", desc: "AI tạo đề xuất", stepIndex: 1 },
              { key: "REVIEW", label: "Chỉnh sửa", desc: "Bạn xác nhận", stepIndex: 2 },
              { key: "ACCEPT", label: "Accept Draft", desc: "Tạo job draft", stepIndex: 3 },
              { key: "PUBLISH", label: "Publish", desc: "Job hiển thị", stepIndex: 4 }
            ].map((step, idx, arr) => {
              // Determine state
              let isDone = false;
              let isActive = false;

              if (step.key === "AI_DRAFT") {
                isDone = hasSuggestion;
              } else if (step.key === "REVIEW") {
                isDone = hasSuggestion && (pageState === "DETAIL_VIEWING" || isAccepted);
                isActive = hasSuggestion && !isAccepted && (pageState === "GENERATED" || pageState === "REFINING");
              } else if (step.key === "ACCEPT") {
                isDone = isAccepted;
                isActive = hasSuggestion && pageState === "DRAFT_CREATED";
              } else if (step.key === "PUBLISH") {
                isDone = isPublished;
                isActive = pageState === "PUBLISHING" || (isAccepted && !isPublished);
              }

              return (
                <React.Fragment key={step.key}>
                  <div className="flex items-center space-x-2.5">
                    {/* Circle Indicator */}
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] transition-all shadow-sm ${
                        isDone
                          ? "bg-brand-cta text-white"
                          : isActive
                          ? "bg-brand-primary text-white ring-4 ring-indigo-50"
                          : "bg-slate-100 border border-slate-200 text-brand-text-light"
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <span>{step.stepIndex}</span>
                      )}
                    </div>

                    {/* Labels */}
                    <div className="text-left">
                      <span
                        className={`block font-bold text-[11px] leading-tight ${
                          isActive
                            ? "text-brand-primary"
                            : isDone
                            ? "text-brand-text-primary"
                            : "text-brand-text-light"
                        }`}
                      >
                        {step.label}
                      </span>
                      <span className="block text-[9px] text-brand-text-light mt-0.5 font-medium leading-none">
                        {step.desc}
                      </span>
                    </div>
                  </div>

                  {idx !== arr.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-3 rounded-full transition-colors ${
                        isDone ? "bg-brand-cta" : isActive ? "bg-brand-primary" : "bg-slate-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
