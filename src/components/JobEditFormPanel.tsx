import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  HelpCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  Sparkles,
  FileDown,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { EditableField } from "./EditableField";
import { SkillTagInput } from "./SkillTagInput";
import { MilestoneEditor } from "./MilestoneEditor";
import { exportToDocx } from "../utils/docxExport";
import { exportToPdfDirect } from "../utils/pdfExport";
import type { AiJobSuggestionViewModel, AiJobAssistantPageState, PreviewSectionKey, SuggestedMilestone } from "../types";

interface JobEditFormPanelProps {
  suggestion: AiJobSuggestionViewModel | null;
  pageState: AiJobAssistantPageState;
  expandedSections: PreviewSectionKey[];
  toggleSection: (section: PreviewSectionKey) => void;
  changedSections: PreviewSectionKey[];
  changedFields: string[];
  onFieldChange: (field: string, value: any) => void;
  onMilestoneChange: (index: number, field: string, value: any) => void;
  onAddMilestone: () => void;
  onRemoveMilestone: (index: number) => void;
  onMilestoneReorder: (newMilestones: SuggestedMilestone[]) => void;
  onSkillsChange: (skills: string[]) => void;
  onOpenDrawer: (drawer: "originalInput" | "aiReviewNotes" | "milestones") => void;
  onAcceptDraft: () => void;
  onPublishJob: () => void;
  onSaveDraft: () => void;
  onRejectSuggestion?: (reason: string) => void;
  onStartOver?: () => void;
}

export const JobEditFormPanel: React.FC<JobEditFormPanelProps> = React.memo(({
  suggestion,
  pageState,
  expandedSections,
  toggleSection,
  changedSections,
  changedFields,
  onFieldChange,
  onMilestoneChange,
  onAddMilestone,
  onRemoveMilestone,
  onMilestoneReorder,
  onSkillsChange,
  onOpenDrawer,
  onAcceptDraft,
  onPublishJob,
  onSaveDraft,
  onRejectSuggestion,
  onStartOver,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);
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
  const isFieldChanged = (field: string) => changedFields.includes(field);

  const isGenerating = pageState === "GENERATING" || pageState === "REFINING";
  const hasSuggestion = suggestion !== null;
  const isAccepted = pageState === "DRAFT_CREATED" || pageState === "PUBLISHING" || pageState === "PUBLISHED";
  const isPublished = pageState === "PUBLISHED";
  const isRejected = pageState === "REJECTED";
  const isFormDisabled = isAccepted || isPublished || isGenerating || isRejected;

  const getStatusText = () => {
    if (isRejected) return { status: "REJECTED", desc: "Đề xuất đã bị từ chối" };
    if (isPublished) return { status: "OPEN", desc: "Job hiển thị với Expert" };
    if (isAccepted) return { status: "DRAFT", desc: "Job draft đã được tạo" };
    if (hasSuggestion) return { status: "AI Suggestion", desc: "Chỉnh sửa trực tiếp hoặc chat với AI" };
    return { status: "Trống", desc: "Chưa nhập yêu cầu" };
  };

  const handleRejectConfirm = async () => {
    if (!onRejectSuggestion || rejectReason.trim().length < 3) return;
    setIsRejecting(true);
    try {
      await onRejectSuggestion(rejectReason.trim());
      setShowRejectForm(false);
      setRejectReason("");
    } finally {
      setIsRejecting(false);
    }
  };

  const statusInfo = getStatusText();

  const accordionVariants = {
    collapsed: { height: 0, opacity: 0, overflow: "hidden" as const },
    expanded: { height: "auto" as const, opacity: 1, overflow: "visible" as const },
  };

  const sectionVariants = {
    initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 },
    animate: shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: 0.15 } },
  };

  const changedSectionHighlight = {
    initial: shouldReduceMotion ? {} : { backgroundColor: "rgba(99, 102, 241, 0.12)", borderColor: "rgba(99, 102, 241, 0.5)" },
    animate: { backgroundColor: "rgba(255, 255, 255, 1)", borderColor: "rgba(228, 231, 236, 1)" },
    transition: { duration: 1.5, ease: "easeOut" as const },
  };

  // Skeleton loading
  const renderSkeleton = () => (
    <div className="space-y-4 animate-pulse select-none">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white border border-brand-border rounded-xl p-5 space-y-3">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 rounded-full bg-slate-200" />
            <div className="h-4 bg-slate-200 rounded w-1/4" />
          </div>
          <div className="space-y-2">
            <div className="h-3 bg-slate-200 rounded w-3/4" />
            <div className="h-3 bg-slate-200 rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );

  // Section header component
  const SectionHeader = ({ section, number, title, badge }: {
    section: PreviewSectionKey;
    number: number;
    title: string;
    badge?: React.ReactNode;
  }) => (
    <div
      onClick={() => toggleSection(section)}
      className="p-4 flex items-center justify-between cursor-pointer border-b border-brand-border select-none"
    >
      <div className="flex items-center space-x-3">
        <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center shadow-inner">
          {number}
        </span>
        <span className="font-bold text-sm text-brand-text-primary">{title}</span>
      </div>
      <div className="flex items-center space-x-2.5">
        {badge}
        {!isFormDisabled && (
          <span className="text-[9px] bg-indigo-50 text-brand-primary font-bold px-1.5 py-0.5 rounded border border-indigo-200 leading-none">
            Editable
          </span>
        )}
        {isSectionExpanded(section) ? (
          <ChevronUp className="w-4 h-4 text-brand-text-muted" />
        ) : (
          <ChevronDown className="w-4 h-4 text-brand-text-muted" />
        )}
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-brand-bg-app h-[calc(100vh-4rem)] overflow-hidden relative border-r border-brand-border">
      {/* Panel Header */}
      <div className="p-4 bg-white border-b border-brand-border flex items-center justify-between shadow-sm select-none">
        <div className="flex items-center space-x-3">
          <h2 className="font-bold text-lg text-brand-text-primary flex items-center gap-2">
            <span className="w-5 h-5 rounded-md bg-brand-primary text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
              <Sparkles className="w-3 h-3" />
            </span>
            Job Draft Editor
          </h2>
          {hasSuggestion && (
            <>
              <span className="bg-brand-success-bg text-[#02AD54] text-[10px] font-bold px-2 py-0.5 rounded-full border border-green-200 shadow-sm leading-none">
                AI Generated
              </span>
              {!isFormDisabled && (
                <span className="bg-amber-50 text-amber-600 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-200 shadow-sm leading-none">
                  ✏️ Interactive
                </span>
              )}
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
              <div className="absolute right-0 mt-2 w-48 bg-white border border-brand-border rounded-xl shadow-lg py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <button
                  onClick={exportToWord}
                  className="w-full flex items-center space-x-2.5 px-4 py-2 text-left text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-blue-500" />
                  <span>Export to Word (.docx)</span>
                </button>
                <button
                  onClick={exportToPdf}
                  className="w-full flex items-center space-x-2.5 px-4 py-2 text-left text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-red-500" />
                  <span>Export to PDF (.pdf)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sub-bar Metadata */}
      {hasSuggestion && (
        <div className="px-6 py-2 border-b border-brand-border bg-slate-50 flex justify-between text-[11px] font-semibold text-brand-text-light select-none">
          <span className="text-brand-primary flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> AI Suggestion • Click any field to edit
          </span>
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
              Start a conversation on the left panel, and AI will auto-populate this interactive form.
            </p>
            <div className="mt-6 border border-slate-200 border-dashed rounded-xl p-4 w-full max-w-[320px] text-left text-xs bg-white space-y-2">
              <span className="font-semibold text-brand-text-primary">What AI will prepare:</span>
              <ul className="space-y-1.5 text-brand-text-muted list-disc list-inside">
                <li>Job summary description — <b>editable</b></li>
                <li>Scope, budget, and timeline — <b>editable</b></li>
                <li>Clarifications & risk review notes</li>
                <li>Suggested milestone deliverables — <b>editable</b></li>
              </ul>
            </div>
          </div>
        )}

        {isGenerating && suggestion === null ? (
          renderSkeleton()
        ) : (
          hasSuggestion && (
            <div className="space-y-4">
              {/* SECTION 1: Job Summary — Editable */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("jobSummary") ? "initial" : "animate"}
                {...(isSectionChanged("jobSummary") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <SectionHeader section="jobSummary" number={1} title="Thông tin chính" />

                <AnimatePresence initial={false}>
                  {isSectionExpanded("jobSummary") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" }}
                    >
                      <div className="p-5 space-y-3 text-xs">
                        <EditableField
                          label="Title"
                          value={suggestion.suggestedTitle}
                          onChange={(val) => onFieldChange("suggestedTitle", val)}
                          isHighlighted={isFieldChanged("suggestedTitle")}
                          isAiGenerated
                          disabled={isFormDisabled}
                          valueClassName="font-bold text-sm text-brand-text-primary"
                        />

                        <div className="grid grid-cols-2 gap-3 border-t border-brand-border pt-3">
                          <EditableField
                            label="Business Domain"
                            value={suggestion.businessDomain || ""}
                            onChange={(val) => onFieldChange("businessDomain", val)}
                            type="select"
                            options={[
                              { label: "E-commerce / Retail", value: "E-commerce / Retail" },
                              { label: "Software Development", value: "Software Development" },
                              { label: "Healthcare", value: "Healthcare" },
                              { label: "Finance / FinTech", value: "Finance / FinTech" },
                              { label: "Education / EdTech", value: "Education / EdTech" },
                              { label: "Marketing / AdTech", value: "Marketing / AdTech" },
                              { label: "Other", value: "Other" },
                            ]}
                            isHighlighted={isFieldChanged("businessDomain")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                          <EditableField
                            label="Category"
                            value={suggestion.categoryName || ""}
                            onChange={(val) => onFieldChange("categoryName", val)}
                            isHighlighted={isFieldChanged("categoryName")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                        </div>

                        <div className="border-t border-brand-border pt-3">
                          <EditableField
                            label="Expected Outcome"
                            value={suggestion.expectedOutcome || ""}
                            onChange={(val) => onFieldChange("expectedOutcome", val)}
                            type="textarea"
                            minRows={2}
                            isHighlighted={isFieldChanged("expectedOutcome")}
                            isAiGenerated
                            disabled={isFormDisabled}
                            valueClassName="text-brand-text-muted text-[11px]"
                          />
                        </div>

                        <div className="border-t border-brand-border pt-3 flex justify-start">
                          <button
                            onClick={() => onOpenDrawer("originalInput")}
                            className="text-brand-primary hover:text-brand-accent-purple font-semibold flex items-center gap-1 hover:underline cursor-pointer text-xs"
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

              {/* SECTION 2: Description — Editable */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("jobSummary") ? "initial" : "animate"}
                {...(isSectionChanged("jobSummary") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm overflow-hidden"
              >
                <SectionHeader section="jobSummary" number={2} title="Mô tả yêu cầu" />

                <AnimatePresence>
                  {isSectionExpanded("jobSummary") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" }}
                    >
                      <div className="p-5 space-y-3 text-xs">
                        <div className="bg-slate-50 border border-brand-border rounded-lg p-3">
                          <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block mb-1">
                            Original Description
                          </span>
                          <p className="text-brand-text-muted text-[11px] leading-relaxed italic">
                            "{suggestion.rawInput}"
                          </p>
                        </div>

                        <EditableField
                          label="Official Description"
                          value={suggestion.suggestedDescription}
                          onChange={(val) => onFieldChange("suggestedDescription", val)}
                          type="textarea"
                          minRows={4}
                          isHighlighted={isFieldChanged("suggestedDescription")}
                          isAiGenerated
                          disabled={isFormDisabled}
                          valueClassName="text-brand-text-muted text-[11px] leading-relaxed"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* SECTION 3: Scope & Budget — Editable */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("scopeDelivery") ? "initial" : "animate"}
                {...(isSectionChanged("scopeDelivery") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <SectionHeader section="scopeDelivery" number={3} title="Phạm vi & Ngân sách" />

                <AnimatePresence initial={false}>
                  {isSectionExpanded("scopeDelivery") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" }}
                    >
                      <div className="p-5 space-y-4 text-xs">
                        <div className="grid grid-cols-2 gap-4">
                          <EditableField
                            label="Budget Type"
                            value={suggestion.budgetType === "FIXED" ? "Fixed Price" : "Hourly"}
                            onChange={(val) =>
                              onFieldChange("budgetType", val === "Fixed Price" ? "FIXED" : "HOURLY")
                            }
                            type="select"
                            options={[
                              { label: "Fixed Price", value: "Fixed Price" },
                              { label: "Hourly", value: "Hourly" },
                            ]}
                            isHighlighted={isFieldChanged("budgetType")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                          <EditableField
                            label="Currency"
                            value={suggestion.currency}
                            onChange={(val) => onFieldChange("currency", val)}
                            type="select"
                            options={[
                              { label: "USD", value: "USD" },
                              { label: "VND", value: "VND" },
                              { label: "EUR", value: "EUR" },
                            ]}
                            isHighlighted={isFieldChanged("currency")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <EditableField
                            label="Budget Min"
                            value={suggestion.suggestedBudgetMin}
                            onChange={(val) => onFieldChange("suggestedBudgetMin", val)}
                            type="number"
                            prefix={suggestion.currency === "VND" ? "" : suggestion.currency === "EUR" ? "€" : "$"}
                            suffix={suggestion.currency === "VND" ? "đ" : ""}
                            isHighlighted={isFieldChanged("suggestedBudgetMin")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                          <EditableField
                            label="Budget Max"
                            value={suggestion.suggestedBudgetMax}
                            onChange={(val) => onFieldChange("suggestedBudgetMax", val)}
                            type="number"
                            prefix={suggestion.currency === "VND" ? "" : suggestion.currency === "EUR" ? "€" : "$"}
                            suffix={suggestion.currency === "VND" ? "đ" : ""}
                            isHighlighted={isFieldChanged("suggestedBudgetMax")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4 border-t border-brand-border pt-4">
                          <EditableField
                            label="Timeline"
                            value={suggestion.suggestedTimelineDays}
                            onChange={(val) => onFieldChange("suggestedTimelineDays", val)}
                            type="number"
                            suffix=" days"
                            isHighlighted={isFieldChanged("suggestedTimelineDays")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                          <EditableField
                            label="Experience Level"
                            value={suggestion.experienceLevel || ""}
                            onChange={(val) => onFieldChange("experienceLevel", val)}
                            type="select"
                            options={[
                              { label: "Entry Level", value: "Entry" },
                              { label: "Intermediate", value: "Intermediate" },
                              { label: "Expert", value: "Expert" },
                            ]}
                            isHighlighted={isFieldChanged("experienceLevel")}
                            isAiGenerated
                            disabled={isFormDisabled}
                          />
                        </div>

                        <div className="border-t border-brand-border pt-4">
                          <SkillTagInput
                            skills={suggestion.suggestedSkills}
                            onChange={onSkillsChange}
                            disabled={isFormDisabled}
                            highlightedSkills={isFieldChanged("suggestedSkills") ? suggestion.suggestedSkills : []}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* SECTION 4: AI Review Notes — Read-only advisory */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("aiReviewNotes") ? "initial" : "animate"}
                {...(isSectionChanged("aiReviewNotes") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <SectionHeader
                  section="aiReviewNotes"
                  number={4}
                  title="Ý kiến đánh giá từ AI"
                  badge={
                    <span className="text-[10px] bg-red-50 text-red-500 font-bold px-2 py-0.5 rounded-full border border-red-200 leading-none">
                      {suggestion.clarifyingQuestions.length + suggestion.riskWarnings.length} alerts
                    </span>
                  }
                />

                <AnimatePresence initial={false}>
                  {isSectionExpanded("aiReviewNotes") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" }}
                    >
                      <div className="p-5 space-y-4 text-xs select-none">
                        <div className="flex items-start space-x-3 bg-indigo-50/50 border border-brand-border rounded-lg p-3">
                          <HelpCircle className="w-4 h-4 text-brand-primary flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-brand-text-primary block">Clarifying Questions</span>
                            <span className="text-brand-text-muted mt-0.5 block">
                              {suggestion.clarifyingQuestions.length} câu hỏi cần làm rõ chi tiết.
                            </span>
                          </div>
                        </div>

                        <div className="flex items-start space-x-3 bg-[#FFF8E6] border border-[#FEB923]/30 rounded-lg p-3">
                          <AlertTriangle className="w-4 h-4 text-brand-warning-text flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-brand-text-primary block">Risks & Warnings</span>
                            <span className="text-brand-text-muted mt-0.5 block">
                              {suggestion.riskWarnings.length} lưu ý về rủi ro scope & budget.
                            </span>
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

              {/* SECTION 5: Milestones — Editable */}
              <motion.div
                variants={sectionVariants}
                animate={isSectionChanged("suggestedMilestones") ? "initial" : "animate"}
                {...(isSectionChanged("suggestedMilestones") ? changedSectionHighlight : {})}
                className="bg-white border border-brand-border rounded-xl shadow-sm transition-all overflow-hidden"
              >
                <SectionHeader
                  section="suggestedMilestones"
                  number={5}
                  title="Milestones đề xuất"
                  badge={
                    <span className="text-[10px] bg-green-50 text-brand-cta font-bold px-2 py-0.5 rounded-full border border-green-200 leading-none">
                      {suggestion.suggestedMilestones.length} steps
                    </span>
                  }
                />

                <AnimatePresence initial={false}>
                  {isSectionExpanded("suggestedMilestones") && (
                    <motion.div
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={accordionVariants}
                      transition={{ duration: 0.18, ease: "easeInOut" }}
                    >
                      <div className="p-5">
                        <MilestoneEditor
                          milestones={suggestion.suggestedMilestones}
                          onMilestoneChange={onMilestoneChange}
                          onAddMilestone={onAddMilestone}
                          onRemoveMilestone={onRemoveMilestone}
                          onReorder={onMilestoneReorder}
                          disabled={isFormDisabled}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          )
        )}
      </div>

      {/* Rejected Banner */}
      {isRejected && suggestion && (
        <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start space-x-3">
          <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-xs font-bold text-red-700">Đề xuất đã bị từ chối</h4>
            {suggestion.rejectionReason && (
              <p className="text-[11px] text-red-600 mt-1 leading-relaxed">
                Lý do: "{suggestion.rejectionReason}"
              </p>
            )}
            {onStartOver && (
              <button
                onClick={onStartOver}
                className="mt-2 flex items-center space-x-1.5 text-[11px] font-bold text-brand-primary hover:text-brand-accent-purple transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tạo đề xuất mới</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Inline Rejection Form */}
      <AnimatePresence>
        {showRejectForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mx-6 mt-2 overflow-hidden"
          >
            <div className="bg-red-50/50 border border-red-200 rounded-xl p-4 space-y-3">
              <label className="text-xs font-bold text-red-700 block">Lý do từ chối:</label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Nhập lý do tại sao bạn muốn từ chối đề xuất này... (tối thiểu 3 ký tự)"
                maxLength={500}
                rows={3}
                className="w-full bg-white border border-red-200 rounded-lg px-3 py-2 text-xs text-brand-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-brand-text-light">
                  {rejectReason.length}/500 ký tự
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => { setShowRejectForm(false); setRejectReason(""); }}
                    className="text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary px-3 py-1.5 rounded-lg border border-brand-border bg-white transition-all"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleRejectConfirm}
                    disabled={rejectReason.trim().length < 3 || isRejecting}
                    className={`text-xs font-bold px-4 py-1.5 rounded-lg transition-all ${
                      rejectReason.trim().length < 3 || isRejecting
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-red-500 hover:bg-red-600 text-white active:scale-95"
                    }`}
                  >
                    {isRejecting ? "Đang từ chối..." : "Xác nhận từ chối"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Control Panel */}
      <div className="p-4 bg-white border-t border-brand-border flex flex-col gap-3 shadow-lg select-none">
        <div className="flex items-center justify-between">
          <div className="text-left">
            <span className="text-[10px] text-brand-text-light uppercase tracking-wider block font-semibold">
              Trạng thái
            </span>
            <div className="flex items-center space-x-1.5 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${
                isRejected ? "bg-red-500" : isPublished ? "bg-purple-500" : isAccepted ? "bg-blue-500" : hasSuggestion ? "bg-amber-500" : "bg-slate-300"
              }`} />
              <span className="font-bold text-xs text-brand-text-primary">{statusInfo.status}</span>
              <span className="text-[10px] text-brand-text-muted">• {statusInfo.desc}</span>
            </div>
          </div>

          <div className="flex space-x-2.5">
            {/* Reject Button */}
            {hasSuggestion && !isAccepted && !isPublished && !isRejected && onRejectSuggestion && (
              <button
                onClick={() => setShowRejectForm(!showRejectForm)}
                disabled={isGenerating || isRejecting}
                className={`border text-xs font-semibold px-4 py-2 rounded-lg transition-all active:scale-95 shadow-sm ${
                  isGenerating || isRejecting
                    ? "opacity-40 cursor-not-allowed active:scale-100 border-slate-200 text-slate-400"
                    : showRejectForm
                    ? "border-red-300 text-red-500 bg-red-50"
                    : "border-red-200 text-red-500 hover:bg-red-50 hover:border-red-300 cursor-pointer"
                }`}
              >
                <span className="flex items-center space-x-1.5">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </span>
              </button>
            )}

            <button
              onClick={onSaveDraft}
              disabled={!hasSuggestion || isAccepted || isPublished || isGenerating || isRejected}
              className={`border border-brand-border hover:bg-slate-50 text-xs font-semibold px-4 py-2 rounded-lg transition-all active:scale-95 shadow-sm ${
                !hasSuggestion || isAccepted || isPublished || isGenerating || isRejected
                  ? "opacity-40 cursor-not-allowed active:scale-100"
                  : "text-brand-text-muted cursor-pointer"
              }`}
            >
              Save Draft
            </button>

            <button
              onClick={onAcceptDraft}
              disabled={!hasSuggestion || isAccepted || isPublished || isGenerating || isRejected}
              className={`border text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-sm active:scale-95 ${
                !hasSuggestion || isAccepted || isPublished || isGenerating || isRejected
                  ? "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed active:scale-100"
                  : "border-brand-primary text-brand-primary hover:bg-[#E7E6FD] hover:border-brand-primary cursor-pointer"
              }`}
            >
              {isAccepted ? "Accepted" : "Accept Draft"}
            </button>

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

        {/* Workflow Stepper */}
        <div className="border-t border-brand-border pt-3.5">
          <div className="flex items-center justify-between text-xs px-2">
            {[
              { key: "AI_DRAFT", label: "Bản nháp AI", desc: "AI tạo đề xuất", stepIndex: 1 },
              { key: "REVIEW", label: "Chỉnh sửa", desc: "Chỉnh tay + Chat", stepIndex: 2 },
              { key: "ACCEPT", label: "Accept Draft", desc: "Tạo job draft", stepIndex: 3 },
              { key: "PUBLISH", label: "Publish", desc: "Job hiển thị", stepIndex: 4 },
            ].map((step, idx, arr) => {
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
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] transition-all shadow-sm ${
                        isDone
                          ? "bg-brand-cta text-white"
                          : isActive
                          ? "bg-brand-primary text-white ring-4 ring-indigo-50"
                          : "bg-slate-100 border border-slate-200 text-brand-text-light"
                      }`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5" /> : <span>{step.stepIndex}</span>}
                    </div>
                    <div className="text-left">
                      <span className={`block font-bold text-[11px] leading-tight ${
                        isActive ? "text-brand-primary" : isDone ? "text-brand-text-primary" : "text-brand-text-light"
                      }`}>
                        {step.label}
                      </span>
                      <span className="block text-[9px] text-brand-text-light mt-0.5 font-medium leading-none">
                        {step.desc}
                      </span>
                    </div>
                  </div>
                  {idx !== arr.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-3 rounded-full transition-colors ${
                      isDone ? "bg-brand-cta" : isActive ? "bg-brand-primary" : "bg-slate-200"
                    }`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});
