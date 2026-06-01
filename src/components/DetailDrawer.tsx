import React, { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { X, HelpCircle, AlertTriangle, CheckSquare, PlaySquare } from "lucide-react";
import type { AiJobSuggestionViewModel } from "../types";

interface DetailDrawerProps {
  isOpen: boolean;
  activeDrawer: null | "originalInput" | "aiReviewNotes" | "milestones";
  suggestion: AiJobSuggestionViewModel | null;
  onClose: () => void;
  onSelectPrompt: (prompt: string, context?: string) => void;
  onClarifyingAnswerChange?: (index: number, value: string) => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = React.memo(({
  isOpen,
  activeDrawer,
  suggestion,
  onClose,
  onSelectPrompt,
  onClarifyingAnswerChange
}) => {
  const shouldReduceMotion = useReducedMotion();

  // Local state to store user's typed answers drafts, preventing instant keystroke sync
  const [draftAnswers, setDraftAnswers] = useState<Record<number, string>>({});

  // Synchronize draft answers when suggestions update
  useEffect(() => {
    if (suggestion?.clarifyingAnswers) {
      const initialDrafts: Record<number, string> = {};
      suggestion.clarifyingAnswers.forEach((ans, idx) => {
        initialDrafts[idx] = ans || "";
      });
      setDraftAnswers(initialDrafts);
    }
  }, [suggestion]);

  if (!isOpen || !suggestion || !activeDrawer) return null;

  // Render the specific content
  const renderContent = () => {
    switch (activeDrawer) {
      case "originalInput":
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-brand-text-primary uppercase tracking-wider mb-2">Original User input</h3>
              <div className="bg-slate-50 border border-brand-border rounded-xl p-4 text-xs text-brand-text-muted italic leading-relaxed shadow-inner">
                "{suggestion.rawInput}"
              </div>
            </div>
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-brand-text-primary">Parsed Context metadata</h4>
              <table className="w-full border-collapse text-xs">
                <tbody>
                  <tr className="border-b border-brand-border">
                    <td className="py-2.5 font-semibold text-brand-text-light">Suggested Model</td>
                    <td className="py-2.5 text-right font-medium text-brand-text-primary">{suggestion.aiModel || "Gemini 1.5 Pro"}</td>
                  </tr>
                  <tr className="border-b border-brand-border">
                    <td className="py-2.5 font-semibold text-brand-text-light">Created At</td>
                    <td className="py-2.5 text-right font-medium text-brand-text-primary">{suggestion.createdAt}</td>
                  </tr>
                  <tr className="border-b border-brand-border">
                    <td className="py-2.5 font-semibold text-brand-text-light">Client ID</td>
                    <td className="py-2.5 text-right font-medium text-brand-text-primary">{suggestion.clientId}</td>
                  </tr>
                  <tr className="border-b border-brand-border">
                    <td className="py-2.5 font-semibold text-brand-text-light">Suggestion ID</td>
                    <td className="py-2.5 text-right font-mono text-[10px] text-brand-primary">{suggestion.id}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );

      case "aiReviewNotes":
        return (
          <div className="space-y-6">
            {/* Clarifying Questions */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-brand-text-primary flex items-center gap-1.5 border-b border-brand-border pb-2">
                <HelpCircle className="w-4.5 h-4.5 text-brand-primary" />
                Questions needing clarification
              </h3>
              <div className="space-y-3">
                {suggestion.clarifyingQuestions.map((q, idx) => {
                  const answer = (suggestion.clarifyingAnswers && suggestion.clarifyingAnswers[idx]) || "";
                  const qText = typeof q === "string" ? q : (q && q.question) || "";
                  const draftValue = draftAnswers[idx] ?? answer;
                  return (
                    <div key={idx} className="bg-indigo-50/40 border border-brand-border rounded-xl p-4 space-y-3.5 shadow-sm">
                      <span className="text-xs font-semibold text-brand-text-primary block leading-relaxed">
                        {idx + 1}. {qText}
                      </span>
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => onSelectPrompt(`Trả lời câu hỏi ${idx + 1}: `, `📋 **Câu hỏi ${idx + 1}:** ${qText}`)}
                          className="bg-white hover:bg-slate-50 border border-brand-primary/30 hover:border-brand-primary text-brand-primary text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
                        >
                          Trả lời qua Chat
                        </button>
                        {answer && (
                          <span className="text-[10px] bg-green-50 text-green-600 font-bold px-2 py-0.5 rounded border border-green-200">
                            Đã trả lời
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between h-6">
                          <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider block">
                            Câu trả lời (Chỉnh sửa thủ công)
                          </span>
                          {draftValue !== answer && (
                            <button
                              onClick={() => onClarifyingAnswerChange?.(idx, draftValue)}
                              className="bg-brand-primary hover:bg-brand-accent-purple text-white text-[10px] font-bold px-2.5 py-1 rounded-md transition-all shadow-sm active:scale-95 cursor-pointer animate-fade-in"
                            >
                              Xác nhận
                            </button>
                          )}
                        </div>
                        <textarea
                          value={draftValue}
                          onChange={(e) => {
                            setDraftAnswers((prev) => ({ ...prev, [idx]: e.target.value }));
                          }}
                          placeholder="Nhập câu trả lời bằng tay..."
                          className="w-full text-xs text-brand-text-primary border border-brand-border rounded-lg p-2 focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-white resize-none outline-none leading-relaxed transition-all shadow-inner"
                          rows={2}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Risk Warnings */}
            <div className="space-y-3 pt-4">
              <h3 className="text-sm font-bold text-brand-text-primary flex items-center gap-1.5 border-b border-brand-border pb-2">
                <AlertTriangle className="w-4.5 h-4.5 text-brand-warning-text" />
                Risk warnings & limitations
              </h3>
              <div className="space-y-2.5">
                {suggestion.riskWarnings.map((w, idx) => (
                  <div key={idx} className="flex items-start space-x-3 bg-brand-warning-bg/50 border border-yellow-200 rounded-xl p-4 shadow-sm select-none">
                    <AlertTriangle className="w-4.5 h-4.5 text-brand-warning-text flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="text-xs font-semibold text-brand-text-primary block">Lưu ý rủi ro {idx + 1}</span>
                      <p className="text-xs text-brand-text-muted mt-1 leading-relaxed">{w}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case "milestones":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <h3 className="text-sm font-bold text-brand-text-primary">Suggested Milestones Detailed View</h3>
              <button
                onClick={() => onSelectPrompt("Hãy điều chỉnh lại milestones: ")}
                className="bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-[10px] font-bold px-3 py-1.5 rounded-lg border border-brand-primary/20 transition-all active:scale-95 cursor-pointer"
              >
                Điều chỉnh qua Chat
              </button>
            </div>
            
            <div className="space-y-4">
              {suggestion.suggestedMilestones.map((m, idx) => (
                <div key={idx} className="bg-white border border-brand-border rounded-xl p-4.5 shadow-sm space-y-3 relative overflow-hidden select-none">
                  {/* Left accent color bar */}
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-brand-primary"></div>
                  
                  <div className="pl-2.5 flex justify-between items-start gap-4">
                    <div>
                      <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider block mb-1">Milestone {idx + 1}</span>
                      <h4 className="font-bold text-sm text-brand-text-primary">{m.title}</h4>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="text-sm font-extrabold text-brand-primary block">{m.amount}%</span>
                      <span className="text-[10px] text-brand-text-light font-semibold block">{m.dueDays} ngày thực hiện</span>
                    </div>
                  </div>

                  {m.description && (
                    <div className="pl-2.5 border-t border-brand-border pt-3">
                      <span className="text-[10px] font-semibold text-brand-text-light block mb-1">Mô tả chi tiết</span>
                      <p className="text-xs text-brand-text-muted leading-relaxed">{m.description}</p>
                    </div>
                  )}

                  {m.acceptanceCriteria && (
                    <div className="pl-2.5 border-t border-[#DCFCE7] bg-[#DCFCE7]/20 p-2.5 rounded-lg mt-1 flex items-start gap-2.5">
                      <CheckSquare className="w-4 h-4 text-brand-cta mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="text-[10px] font-bold text-[#15803D] uppercase tracking-wider block">Tiêu chí nghiệm thu (Acceptance)</span>
                        <p className="text-xs text-brand-text-muted mt-0.5 leading-relaxed">{m.acceptanceCriteria}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const getTitle = () => {
    switch (activeDrawer) {
      case "originalInput": return "Original Input Details";
      case "aiReviewNotes": return "AI Review Details";
      case "milestones": return "Suggested Milestones";
      default: return "Details";
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Black backdrop shadow overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black cursor-pointer"
          />

          {/* Drawer panel body */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
            animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 350 }}
            className="w-full max-w-md bg-white h-full relative z-10 flex flex-col shadow-2xl border-l border-brand-border"
          >
            {/* Header */}
            <div className="p-4 border-b border-brand-border flex items-center justify-between bg-slate-50 select-none">
              <h2 className="font-bold text-base text-brand-text-primary flex items-center gap-2">
                <PlaySquare className="w-5 h-5 text-brand-primary" />
                {getTitle()}
              </h2>
              <button
                onClick={onClose}
                className="p-1 hover:bg-slate-200 rounded-full transition-colors cursor-pointer text-brand-text-muted hover:text-brand-text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {renderContent()}
            </div>

            {/* Bottom Actions footer */}
            <div className="p-4 border-t border-brand-border bg-slate-50 flex justify-end">
              <button
                onClick={onClose}
                className="bg-white hover:bg-slate-100 border border-brand-border rounded-lg px-4 py-2 text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                Close details
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
});

export default DetailDrawer;
