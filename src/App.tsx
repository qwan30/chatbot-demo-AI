import { useState, useCallback, useRef, useEffect, lazy, Suspense } from "react";
import { TopNav } from "./components/TopNav";
import type { ActiveRole } from "./components/TopNav";
import { Sidebar } from "./components/Sidebar";
import { AiChatPanel } from "./components/AiChatPanel";
import { JobEditFormPanel } from "./components/JobEditFormPanel";
import { useDebounceLocalStorage } from "./hooks/useDebounceLocalStorage";
import type {
  ChatMessage,
  AiJobSuggestionViewModel,
  AiJobAssistantPageState,
  PreviewSectionKey,
  ChatSession,
  SuggestedMilestone,
} from "./types";
import { CheckCircle2, ChevronRight, Eye, Sparkles, Star } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import type { RecommendationResult } from "./components/ExpertMatchingPanel";

// Lazy load heavy components
const DetailDrawer = lazy(() => import("./components/DetailDrawer"));
const ExpertMatchingPanel = lazy(() => import("./components/ExpertMatchingPanel"));
const AiServiceGeneratorPanel = lazy(() => import("./components/AiServiceGeneratorPanel"));

const ensureMilestoneIds = (sug: AiJobSuggestionViewModel | null): AiJobSuggestionViewModel | null => {
  if (!sug) return null;
  if (!sug.suggestedMilestones) return sug;

  let hasChanges = false;
  const sanitizedMilestones = sug.suggestedMilestones.map((m) => {
    if (!m.id) {
      hasChanges = true;
      return {
        ...m,
        id: `ms-${Math.random().toString(36).substring(2, 11)}`,
      };
    }
    return m;
  });

  if (!hasChanges) return sug;

  return {
    ...sug,
    suggestedMilestones: sanitizedMilestones,
  };
};

function App() {
  const apiBase = import.meta.env.VITE_API_URL || "";
  // Resizing states
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = localStorage.getItem("layout_sidebar_width");
    return saved ? parseInt(saved, 10) : 256;
  });
  const [chatWidth, setChatWidth] = useState<number>(() => {
    const saved = localStorage.getItem("layout_chat_width");
    return saved ? parseInt(saved, 10) : 384;
  });

  // Persist layout widths — debounced to avoid blocking main thread during drag
  useDebounceLocalStorage("layout_sidebar_width", sidebarWidth, 500);
  useDebounceLocalStorage("layout_chat_width", chatWidth, 500);

  // rAF ref for smooth drag resize
  const rafRef = useRef<number | null>(null);

  const handleSidebarMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const doDrag = (moveEvent: MouseEvent) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const deltaX = moveEvent.clientX - startX;
        const newWidth = Math.max(180, Math.min(400, startWidth + deltaX));
        setSidebarWidth(newWidth);
      });
    };

    const stopDrag = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      document.removeEventListener("mousemove", doDrag);
      document.removeEventListener("mouseup", stopDrag);
    };

    document.addEventListener("mousemove", doDrag);
    document.addEventListener("mouseup", stopDrag);
  }, [sidebarWidth]);

  const handleChatMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = chatWidth;

    const doDrag = (moveEvent: MouseEvent) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const deltaX = moveEvent.clientX - startX;
        const newWidth = Math.max(300, Math.min(700, startWidth + deltaX));
        setChatWidth(newWidth);
      });
    };

    const stopDrag = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      document.removeEventListener("mousemove", doDrag);
      document.removeEventListener("mouseup", stopDrag);
    };

    document.addEventListener("mousemove", doDrag);
    document.addEventListener("mouseup", stopDrag);
  }, [chatWidth]);

  // Session state
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem("ai_sessions");
    return saved ? JSON.parse(saved) : [];
  });
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    return localStorage.getItem("active_session_id") || null;
  });

  const [pageState, setPageState] = useState<AiJobAssistantPageState>(() => {
    const activeId = localStorage.getItem("active_session_id");
    if (activeId) {
      const savedState = localStorage.getItem(`session_pagestate_${activeId}`);
      return (savedState as AiJobAssistantPageState) || "EMPTY";
    }
    return "EMPTY";
  });
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const activeId = localStorage.getItem("active_session_id");
    if (activeId) {
      const savedMsgs = localStorage.getItem(`session_messages_${activeId}`);
      return savedMsgs ? JSON.parse(savedMsgs) : [];
    }
    return [];
  });
  const [suggestion, setSuggestion] = useState<AiJobSuggestionViewModel | null>(() => {
    const activeId = localStorage.getItem("active_session_id");
    if (activeId) {
      const savedSug = localStorage.getItem(`session_suggestion_${activeId}`);
      return savedSug ? ensureMilestoneIds(JSON.parse(savedSug)) : null;
    }
    return null;
  });

  // UI states for progressive disclosure
  const [expandedSections, setExpandedSections] = useState<PreviewSectionKey[]>(["jobSummary"]);
  const [activeDrawer, setActiveDrawer] = useState<null | "originalInput" | "aiReviewNotes" | "milestones">(null);
  const [changedSections, setChangedSections] = useState<PreviewSectionKey[]>([]);
  const [changedFields, setChangedFields] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPublishSuccess, setShowPublishSuccess] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [showInviteSuccess, setShowInviteSuccess] = useState(false);
  const [invitedExpert, setInvitedExpert] = useState("");
  const [selectedExpertDetail, setSelectedExpertDetail] = useState<RecommendationResult | null>(null);
  const [chatInputValue, setChatInputValue] = useState("");
  const [activeRole, setActiveRole] = useState<ActiveRole>("CLIENT");

  // Debounced PATCH ref
  const patchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced localStorage sync refs
  const messagesSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync sessions to localStorage — debounced 300ms
  useDebounceLocalStorage("ai_sessions", sessions, 300);

  // Sync activeSessionId to localStorage — immediate (small value)
  useEffect(() => {
    if (activeSessionId) {
      localStorage.setItem("active_session_id", activeSessionId);
    } else {
      localStorage.removeItem("active_session_id");
    }
  }, [activeSessionId]);

  // Sync suggestion to localStorage for active session — debounced 300ms
  useDebounceLocalStorage(
    activeSessionId ? `session_suggestion_${activeSessionId}` : "",
    suggestion,
    300
  );

  // Sync pageState to localStorage for active session — immediate (small value)
  useEffect(() => {
    if (activeSessionId) {
      localStorage.setItem(`session_pagestate_${activeSessionId}`, pageState);
    }
  }, [pageState, activeSessionId]);

  // Sync messages and update session metadata — debounced 300ms
  useEffect(() => {
    if (activeSessionId && messages.length > 0) {
      if (messagesSaveRef.current) clearTimeout(messagesSaveRef.current);
      messagesSaveRef.current = setTimeout(() => {
        localStorage.setItem(`session_messages_${activeSessionId}`, JSON.stringify(messages));
      }, 300);
      
      setSessions((prev) => {
        const lastMsg = messages[messages.length - 1];
        const lastTime = lastMsg ? lastMsg.createdAt : "";
        const count = messages.length;
        
        return prev.map((s) => {
          if (s.id === activeSessionId && (s.lastMessageAt !== lastTime || s.messageCount !== count)) {
            return {
              ...s,
              lastMessageAt: lastTime || s.lastMessageAt,
              messageCount: count,
            };
          }
          return s;
        });
      });
    }
    return () => {
      if (messagesSaveRef.current) clearTimeout(messagesSaveRef.current);
    };
  }, [messages, activeSessionId]);

  // Auto-create initial session if none exist
  useEffect(() => {
    if (sessions.length === 0) {
      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const initialId = `session-${Date.now()}`;
      const initialSession: ChatSession = {
        id: initialId,
        title: "New Chat",
        status: "active",
        lastMessageAt: timeStr,
        messageCount: 0,
        suggestionId: null,
      };
      setSessions([initialSession]);
      setActiveSessionId(initialId);
      
      localStorage.setItem(`session_messages_${initialId}`, JSON.stringify([]));
      localStorage.setItem(`session_pagestate_${initialId}`, "EMPTY");
    }
  }, [sessions.length]);

  // ========== FORM EDIT HANDLERS ==========

  const handleFieldChange = useCallback(
    (field: string, value: any) => {
      setSuggestion((prev) => {
        if (!prev) return null;
        const updated = { ...prev, [field]: value };

        // Handle currency change with automatic budget conversion
        if (field === "currency" && prev.currency !== value) {
          if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
          
          const oldCurrency = prev.currency;
          const newCurrency = value;
          const min = prev.suggestedBudgetMin || 0;
          const max = prev.suggestedBudgetMax || 0;

          // Convert from old currency to USD base
          let minInUsd = min;
          let maxInUsd = max;
          if (oldCurrency === "VND") {
            minInUsd = min / 25000;
            maxInUsd = max / 25000;
          } else if (oldCurrency === "EUR") {
            minInUsd = min * 1.08;
            maxInUsd = max * 1.08;
          }

          // Convert from USD base to new currency
          let newMin = minInUsd;
          let newMax = maxInUsd;
          if (newCurrency === "VND") {
            newMin = Math.round(minInUsd * 25000);
            newMax = Math.round(maxInUsd * 25000);
            if (newMin >= 100000) {
              newMin = Math.round(newMin / 100000) * 100000;
              newMax = Math.round(newMax / 100000) * 100000;
            }
          } else if (newCurrency === "EUR") {
            newMin = Math.round(minInUsd / 1.08);
            newMax = Math.round(maxInUsd / 1.08);
          } else {
            newMin = Math.round(minInUsd);
            newMax = Math.round(maxInUsd);
          }

          updated.suggestedBudgetMin = newMin;
          updated.suggestedBudgetMax = newMax;

          // Perform immediate PATCH for currency and budget min/max
          setTimeout(async () => {
            try {
              await fetch(`${apiBase}/api/v1/ai/job-assistant/${prev.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  currency: value,
                  suggestedBudgetMin: newMin,
                  suggestedBudgetMax: newMax
                }),
              });
            } catch (err) {
              console.error("PATCH currency change failed:", err);
            }
          }, 800);

          return updated;
        }

        // Debounced PATCH to backend for general fields
        if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
        patchTimerRef.current = setTimeout(async () => {
          try {
            await fetch(`${apiBase}/api/v1/ai/job-assistant/${prev.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ [field]: value }),
            });
          } catch (err) {
            console.error("PATCH failed:", err);
          }
        }, 800);

        return updated;
      });

      // Insert system message in chat
      const fieldLabels: Record<string, string> = {
        suggestedTitle: "Title",
        suggestedDescription: "Description",
        businessDomain: "Business Domain",
        categoryName: "Category",
        expectedOutcome: "Expected Outcome",
        budgetType: "Budget Type",
        suggestedBudgetMin: "Budget Min",
        suggestedBudgetMax: "Budget Max",
        currency: "Currency",
        suggestedTimelineDays: "Timeline",
        experienceLevel: "Experience Level",
      };
      const label = fieldLabels[field] || field;
      const systemMsg: ChatMessage = {
        id: `sys-${Date.now()}`,
        role: "system",
        content: `📝 ${label} updated to "${value}" (manual edit)`,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, systemMsg]);

      // Debounced PATCH to backend
      if (suggestion) {
        if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
        patchTimerRef.current = setTimeout(async () => {
          try {
            await fetch(`${apiBase}/api/v1/ai/job-assistant/${suggestion.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ [field]: value }),
            });
          } catch (err) {
            console.error("PATCH failed:", err);
          }
        }, 800);
      }
    },
    [suggestion]
  );

  const saveMilestonesToBackend = useCallback((id: string, milestones: SuggestedMilestone[]) => {
    if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
    patchTimerRef.current = setTimeout(async () => {
      try {
        await fetch(`${apiBase}/api/v1/ai/job-assistant/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ suggestedMilestones: milestones }),
        });
      } catch (err) {
        console.error("PATCH milestones failed:", err);
      }
    }, 800);
  }, []);

  const handleMilestoneChange = useCallback(
    (index: number, field: string, value: any) => {
      setSuggestion((prev) => {
        if (!prev) return null;
        const newMilestones = [...prev.suggestedMilestones];
        newMilestones[index] = { ...newMilestones[index], [field]: value };
        saveMilestonesToBackend(prev.id, newMilestones);
        return { ...prev, suggestedMilestones: newMilestones };
      });
    },
    [saveMilestonesToBackend]
  );

  const handleAddMilestone = useCallback(() => {
    setSuggestion((prev) => {
      if (!prev) return null;
      const newMilestone = {
        id: Math.random().toString(),
        title: "New Milestone",
        description: "",
        amount: 0,
        dueDays: 3,
        acceptanceCriteria: "",
        orderIndex: prev.suggestedMilestones.length + 1,
      };
      const newMilestones = [...prev.suggestedMilestones, newMilestone];
      saveMilestonesToBackend(prev.id, newMilestones);
      return { ...prev, suggestedMilestones: newMilestones };
    });
  }, [saveMilestonesToBackend]);

  const handleRemoveMilestone = useCallback((index: number) => {
    setSuggestion((prev) => {
      if (!prev) return null;
      const newMilestones = prev.suggestedMilestones.filter((_, i) => i !== index);
      const reindexed = newMilestones.map((m, i) => ({ ...m, orderIndex: i + 1 }));
      saveMilestonesToBackend(prev.id, reindexed);
      return { ...prev, suggestedMilestones: reindexed };
    });
  }, [saveMilestonesToBackend]);

  const handleMilestoneReorder = useCallback((newMilestones: SuggestedMilestone[]) => {
    setSuggestion((prev) => {
      if (!prev) return null;
      const reindexed = newMilestones.map((m, i) => ({ ...m, orderIndex: i + 1 }));
      saveMilestonesToBackend(prev.id, reindexed);
      return {
        ...prev,
        suggestedMilestones: reindexed
      };
    });
  }, [saveMilestonesToBackend]);

  const handleSkillsChange = useCallback((skills: string[]) => {
    setSuggestion((prev) => (prev ? { ...prev, suggestedSkills: skills } : null));
  }, []);

  const handleClarifyingAnswerChange = useCallback(
    (index: number, value: string) => {
      setSuggestion((prev) => {
        if (!prev) return null;
        const newAnswers = [...(prev.clarifyingAnswers || [])];
        while (newAnswers.length < prev.clarifyingQuestions.length) {
          newAnswers.push("");
        }
        newAnswers[index] = value;

        // Debounced PATCH to backend
        if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
        patchTimerRef.current = setTimeout(async () => {
          try {
            await fetch(`${apiBase}/api/v1/ai/job-assistant/${prev.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ clarifyingAnswers: newAnswers }),
            });
          } catch (err) {
            console.error("PATCH clarifyingAnswers failed:", err);
          }
        }, 800);

        return { ...prev, clarifyingAnswers: newAnswers };
      });

      // Insert system message in chat
      const systemMsg: ChatMessage = {
        id: `sys-${Date.now()}`,
        role: "system",
        content: `📝 Trả lời câu hỏi ${index + 1} updated to "${value}" (manual edit)`,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, systemMsg]);
    },
    []
  );

  // ========== CHAT MESSAGE HANDLER ==========

  const handleSendMessage = useCallback(async (text: string) => {
    if (isProcessing) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      content: text,
      createdAt: timeStr,
      status: "sent",
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsProcessing(true);

    const isFirst = pageState === "EMPTY" || suggestion === null;

    if (isFirst) {
      setPageState("GENERATING");

      try {
        const response = await fetch(`${apiBase}/api/v1/ai/job-assistant`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: text }),
        });

        if (!response.ok) throw new Error("Failed to generate job suggestion");
        
        const resData = await response.json();
        const newSuggestion: AiJobSuggestionViewModel = resData.data;

        const sessionTitle = text.length > 40 ? text.substring(0, 40) + "..." : text;
        const aiMsg: ChatMessage = {
          id: Math.random().toString(),
          role: "assistant",
          content:
            "Em đã tạo bản Job Draft dựa trên yêu cầu của bạn và tự động điền vào form bên phải. Bạn có thể:\n\n• **Chỉnh sửa trực tiếp** bằng cách click vào bất kỳ trường nào trên form\n• **Chat với AI** để sửa theo yêu cầu (ví dụ: \"sửa budget thành 20,000\")\n\nHãy review và chỉnh sửa theo ý bạn nhé!",
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        const finalMsgs = [userMsg, aiMsg];
        setSuggestion(ensureMilestoneIds(newSuggestion));
        setPageState("GENERATED");
        setMessages(finalMsgs);

        if (activeSessionId) {
          // Update the existing active empty session in the list
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSessionId
                ? { ...s, title: sessionTitle, suggestionId: newSuggestion.id, lastMessageAt: timeStr, messageCount: 2 }
                : s
            )
          );
          localStorage.setItem(`session_messages_${activeSessionId}`, JSON.stringify(finalMsgs));
          localStorage.setItem(`session_suggestion_${activeSessionId}`, JSON.stringify(newSuggestion));
          localStorage.setItem(`session_pagestate_${activeSessionId}`, "GENERATED");
        } else {
          // Fallback: Create a new session if activeSessionId is null
          const targetSessionId = `session-${Date.now()}`;
          const newSession: ChatSession = {
            id: targetSessionId,
            title: sessionTitle,
            status: "active",
            lastMessageAt: timeStr,
            messageCount: 2,
            suggestionId: newSuggestion.id,
          };
          setSessions((prev) => [newSession, ...prev]);
          setActiveSessionId(targetSessionId);
          localStorage.setItem(`session_messages_${targetSessionId}`, JSON.stringify(finalMsgs));
          localStorage.setItem(`session_suggestion_${targetSessionId}`, JSON.stringify(newSuggestion));
          localStorage.setItem(`session_pagestate_${targetSessionId}`, "GENERATED");
        }
      } catch (err: any) {
        console.error("API Error:", err);
        setPageState("ERROR");
      } finally {
        setIsProcessing(false);
        setExpandedSections(["jobSummary"]);
      }
    } else {
      setPageState("REFINING");

      try {
        const response = await fetch(`${apiBase}/api/v1/ai/job-assistant/${suggestion.id}/refine`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        });

        if (!response.ok) throw new Error("Failed to refine job suggestion");

        const resData = await response.json();
        const data = resData.data;
        const updatedSuggestion: AiJobSuggestionViewModel = data.suggestion;
        const aiResponse: string = data.aiResponse;
        const apiChangedFields: string[] = data.changedFields || [];

        // Check if this is an advisory response (no form changes)
        // Use changedFields from API instead of expensive JSON.stringify comparison
        const isAdvisory = apiChangedFields.length === 0;

        if (!isAdvisory) {
          // Map changed fields to affected sections
          const fieldToSection: Record<string, PreviewSectionKey> = {
            suggestedTitle: "jobSummary",
            suggestedDescription: "jobSummary",
            businessDomain: "jobSummary",
            categoryName: "jobSummary",
            expectedOutcome: "jobSummary",
            budgetType: "scopeDelivery",
            suggestedBudgetMin: "scopeDelivery",
            suggestedBudgetMax: "scopeDelivery",
            currency: "scopeDelivery",
            suggestedTimelineDays: "scopeDelivery",
            experienceLevel: "scopeDelivery",
            suggestedSkills: "scopeDelivery",
          };

          const affectedSections: PreviewSectionKey[] = [];
          for (const field of apiChangedFields) {
            const section = fieldToSection[field];
            if (section && !affectedSections.includes(section)) {
              affectedSections.push(section);
            }
          }

          // Also do a quick diff for milestones / review notes
          // Shallow comparison instead of JSON.stringify for milestones
          if (
            suggestion.suggestedMilestones.length !== updatedSuggestion.suggestedMilestones.length ||
            suggestion.suggestedMilestones.some((m, i) => 
              m.title !== updatedSuggestion.suggestedMilestones[i]?.title ||
              m.amount !== updatedSuggestion.suggestedMilestones[i]?.amount ||
              m.dueDays !== updatedSuggestion.suggestedMilestones[i]?.dueDays
            )
          ) {
            if (!affectedSections.includes("suggestedMilestones")) affectedSections.push("suggestedMilestones");
          }
          // Shallow comparison for clarifying questions and risk warnings
          if (
            suggestion.clarifyingQuestions.length !== updatedSuggestion.clarifyingQuestions.length ||
            suggestion.riskWarnings.length !== updatedSuggestion.riskWarnings.length
          ) {
            if (!affectedSections.includes("aiReviewNotes")) affectedSections.push("aiReviewNotes");
          }
          if (affectedSections.length === 0) affectedSections.push("jobSummary");

          setSuggestion(ensureMilestoneIds(updatedSuggestion));
          setPageState("GENERATED");
          setChangedSections(affectedSections);
          setChangedFields(apiChangedFields);
        } else {
          // Advisory mode — no form changes, just show the response
          setPageState("GENERATED");
        }

        const aiMsg: ChatMessage = {
          id: Math.random().toString(),
          role: "assistant",
          content: aiResponse,
          isUpdateBadge: !isAdvisory && apiChangedFields.length > 0,
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        setMessages((prev) => [...prev, aiMsg]);

        // Clear highlights after animation
        setTimeout(() => {
          setChangedSections([]);
          setChangedFields([]);
        }, 2000);
      } catch (err: any) {
        console.error("API Error:", err);
        setPageState("ERROR");
      } finally {
        setIsProcessing(false);
      }
    }
  }, [isProcessing, pageState, suggestion, activeSessionId]);

  // ========== UI HANDLERS ==========

  const toggleSection = useCallback((section: PreviewSectionKey) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    );
  }, []);

  const handleSelectPrompt = useCallback((prompt: string, context?: string) => {
    setActiveDrawer(null);
    if (context) {
      const contextMsg: ChatMessage = {
        id: `ctx-${Date.now()}`,
        role: "system",
        content: context,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, contextMsg]);
    }
    setChatInputValue(prompt);
  }, []);

  const handleReset = useCallback(() => {
    setActiveSessionId(null);
    setPageState("EMPTY");
    setMessages([]);
    setSuggestion(null);
    setExpandedSections(["jobSummary"]);
    setActiveDrawer(null);
    setChangedSections([]);
    setChangedFields([]);
    setIsProcessing(false);
    setShowPublishSuccess(false);
    setShowRecommendations(false);
    setSelectedExpertDetail(null);
    setChatInputValue("");
  }, []);

  const handleSaveDraft = useCallback(() => {
    alert("Draft saved successfully!");
  }, []);

  const handleAcceptDraft = useCallback(async () => {
    if (!suggestion || pageState === "DRAFT_CREATED") return;

    setPageState("ACCEPTING");
    setIsProcessing(true);

    try {
      const response = await fetch(`${apiBase}/api/v1/ai/job-assistant/${suggestion.id}/accept`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to accept suggestion");
      const resData = await response.json();
      const jobId = resData.data.job.id;

      setSuggestion((prev) => (prev ? { ...prev, jobId } : null));
      setPageState("DRAFT_CREATED");

      // Update session status
      if (activeSessionId) {
        setSessions((prev) =>
          prev.map((s) => (s.id === activeSessionId ? { ...s, status: "draft_created" as const } : s))
        );
      }

      const systemMsg: ChatMessage = {
        id: Math.random().toString(),
        role: "assistant",
        content: `🎉 Job draft đã được tạo thành công! ID: #${jobId}. Bạn có thể nhấp vào nút "Publish Job" để xuất bản công việc cho các ứng viên.`,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, systemMsg]);
    } catch (err: any) {
      console.error("API Error:", err);
      setPageState("ERROR");
    } finally {
      setIsProcessing(false);
    }
  }, [suggestion, pageState, activeSessionId]);

  const handlePublishJob = useCallback(async () => {
    if (!suggestion || !suggestion.jobId) return;

    setPageState("PUBLISHING");
    setIsProcessing(true);

    try {
      const response = await fetch(`${apiBase}/api/v1/jobs/${suggestion.jobId}/publish`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to publish job");

      setPageState("PUBLISHED");
      setShowPublishSuccess(true);

      // Update session status
      if (activeSessionId) {
        setSessions((prev) =>
          prev.map((s) => (s.id === activeSessionId ? { ...s, status: "published" as const } : s))
        );
      }

      const systemMsg: ChatMessage = {
        id: Math.random().toString(),
        role: "assistant",
        content: `🎉 Chúc mừng! Công việc đã được xuất bản thành công dưới trạng thái OPEN. Các freelancer có thể ứng tuyển ngay lúc này.`,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, systemMsg]);
    } catch (err: any) {
      console.error("API Error:", err);
      setPageState("ERROR");
    } finally {
      setIsProcessing(false);
    }
  }, [suggestion, activeSessionId]);

  const handleOpenDrawer = useCallback((drawer: "originalInput" | "aiReviewNotes" | "milestones") => {
    setActiveDrawer(drawer);
  }, []);

  const handlePostJobClick = useCallback(() => {
    handleSendMessage("Tôi muốn đăng tuyển công việc mới.");
  }, [handleSendMessage]);

  const handleCloseDrawer = useCallback(() => {
    setActiveDrawer(null);
  }, []);

  const handleInviteSuccess = useCallback((expertName: string) => {
    setInvitedExpert(expertName);
    setShowInviteSuccess(true);
  }, []);

  const handleRejectSuggestion = useCallback(async (reason: string) => {
    if (!suggestion) return;

    try {
      const response = await fetch(`${apiBase}/api/v1/ai/job-assistant/${suggestion.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const errorCode = errData?.error?.code;
        let errorMsg = "Something went wrong. Please try again.";
        if (errorCode === "VALIDATION_ERROR") errorMsg = "Please provide a valid rejection reason.";
        else if (errorCode === "NOT_FOUND") errorMsg = "This suggestion could not be found.";
        else if (errorCode === "CONFLICT") errorMsg = "This suggestion can no longer be rejected.";
        throw new Error(errorMsg);
      }

      setSuggestion((prev) => prev ? { ...prev, status: "REJECTED", rejectionReason: reason } : null);
      setPageState("REJECTED");

      const systemMsg: ChatMessage = {
        id: `sys-reject-${Date.now()}`,
        role: "system",
        content: `❌ AI suggestion was rejected. Reason: "${reason}"`,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, systemMsg]);

      // Update session status
      if (activeSessionId) {
        setSessions((prev) =>
          prev.map((s) => (s.id === activeSessionId ? { ...s, status: "active" as const } : s))
        );
      }
    } catch (err: any) {
      console.error("Reject failed:", err);
      const errorMsg: ChatMessage = {
        id: `sys-err-${Date.now()}`,
        role: "system",
        content: `⚠️ ${err.message}`,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  }, [suggestion, activeSessionId]);

  // ========== SESSION HANDLERS ==========

  const handleNewSession = useCallback(() => {
    // If the current active session is already empty, just keep it
    const activeSession = sessions.find((s) => s.id === activeSessionId);
    if (activeSession && activeSession.messageCount === 0) {
      return;
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const newSessionId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newSessionId,
      title: "New Chat",
      status: "active",
      lastMessageAt: timeStr,
      messageCount: 0,
      suggestionId: null,
    };

    // Reset state using handleReset helper to avoid code duplication
    handleReset();

    // Prepend and select the new session
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSessionId);

    // Initialize in localStorage
    localStorage.setItem(`session_messages_${newSessionId}`, JSON.stringify([]));
    localStorage.setItem(`session_pagestate_${newSessionId}`, "EMPTY");
  }, [sessions, activeSessionId, handleReset]);

  const handleSelectSession = useCallback((sessionId: string) => {
    const savedMsgs = localStorage.getItem(`session_messages_${sessionId}`);
    const msgs = savedMsgs ? JSON.parse(savedMsgs) : [];

    const savedSug = localStorage.getItem(`session_suggestion_${sessionId}`);
    const sug = savedSug ? JSON.parse(savedSug) : null;

    const savedPageState = localStorage.getItem(`session_pagestate_${sessionId}`);
    const pgState = (savedPageState as AiJobAssistantPageState) || (sug ? "GENERATED" : "EMPTY");

    setActiveSessionId(sessionId);
    setMessages(msgs);
    setSuggestion(ensureMilestoneIds(sug));
    setPageState(pgState);
    
    setExpandedSections(["jobSummary"]);
    setActiveDrawer(null);
    setChangedSections([]);
    setChangedFields([]);
    setShowPublishSuccess(false);
    setShowRecommendations(false);
    setSelectedExpertDetail(null);
    setChatInputValue("");
  }, []);

  const handleDeleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    localStorage.removeItem(`session_messages_${sessionId}`);
    localStorage.removeItem(`session_suggestion_${sessionId}`);
    localStorage.removeItem(`session_pagestate_${sessionId}`);
    if (activeSessionId === sessionId) {
      handleReset();
      setActiveSessionId(null);
    }
  }, [activeSessionId, handleReset]);

  const handleTogglePinSession = useCallback((sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, isPinned: !s.isPinned } : s))
    );
  }, []);

  const handleRenameSession = useCallback((sessionId: string, newTitle: string) => {
    if (!newTitle.trim()) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, title: newTitle.trim() } : s))
    );
  }, []);

  return (
    <div className="min-h-screen bg-brand-bg-app flex flex-col font-sans select-none overflow-hidden">
      {/* Top Header */}
      <TopNav
        onPostJobClick={handlePostJobClick}
        activeRole={activeRole}
        onRoleChange={setActiveRole}
      />

      {/* Main Layout Area */}
      {activeRole === "CLIENT" ? (
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Sidebar — Session Manager */}
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onNewSession={handleNewSession}
          onSelectSession={handleSelectSession}
          onDeleteSession={handleDeleteSession}
          width={sidebarWidth}
          onTogglePinSession={handleTogglePinSession}
          onRenameSession={handleRenameSession}
        />

        {/* Resizer Sidebar */}
        <div
          className="w-2 cursor-col-resize bg-transparent hover:bg-brand-primary/10 transition-colors flex-shrink-0 relative group z-30"
          onMouseDown={handleSidebarMouseDown}
        >
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-brand-border group-hover:w-[2px] group-hover:bg-brand-primary transition-all" />
        </div>

        {/* Content Pane */}
        <main className="flex-1 flex overflow-hidden">
          {/* Chat Panel */}
          <AiChatPanel
            messages={messages}
            inputValue={chatInputValue}
            setInputValue={setChatInputValue}
            onSendMessage={handleSendMessage}
            onReset={handleReset}
            isProcessing={isProcessing}
            width={chatWidth}
            suggestion={suggestion}
          />

          {/* Resizer Chat */}
          <div
            className="w-2 cursor-col-resize bg-transparent hover:bg-brand-primary/10 transition-colors flex-shrink-0 relative group z-30"
            onMouseDown={handleChatMouseDown}
          >
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-brand-border group-hover:w-[2px] group-hover:bg-brand-primary transition-all" />
          </div>

          {/* Editable Form Panel */}
          <JobEditFormPanel
            suggestion={suggestion}
            pageState={pageState}
            expandedSections={expandedSections}
            toggleSection={toggleSection}
            changedSections={changedSections}
            changedFields={changedFields}
            onFieldChange={handleFieldChange}
            onMilestoneChange={handleMilestoneChange}
            onAddMilestone={handleAddMilestone}
            onRemoveMilestone={handleRemoveMilestone}
            onMilestoneReorder={handleMilestoneReorder}
            onSkillsChange={handleSkillsChange}
            onOpenDrawer={handleOpenDrawer}
            onAcceptDraft={handleAcceptDraft}
            onPublishJob={handlePublishJob}
            onSaveDraft={handleSaveDraft}
            onRejectSuggestion={handleRejectSuggestion}
            onStartOver={handleNewSession}
          />
        </main>
      </div>
      ) : (
        /* Expert Workspace */
        <div className="flex flex-1 overflow-hidden relative">
          <Suspense fallback={
            <div className="flex-1 flex items-center justify-center text-sm text-brand-text-muted">
              Loading Expert workspace...
            </div>
          }>
            <AiServiceGeneratorPanel />
          </Suspense>
        </div>
      )}

      {/* Sliding Details Drawer */}
      <Suspense fallback={null}>
        <DetailDrawer
          isOpen={activeDrawer !== null}
          activeDrawer={activeDrawer}
          suggestion={suggestion}
          onClose={handleCloseDrawer}
          onSelectPrompt={handleSelectPrompt}
          onClarifyingAnswerChange={handleClarifyingAnswerChange}
        />
      </Suspense>

      {/* Publish Success Modal */}
      <AnimatePresence>
        {showPublishSuccess && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm select-none overflow-y-auto">
            {/* Confetti particles */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[...Array(15)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{
                    opacity: 1,
                    scale: Math.random() * 0.6 + 0.4,
                    x: "50vw",
                    y: "50vh",
                  }}
                  animate={{
                    y: ["50vh", `${Math.random() * 80 + 10}vh`],
                    x: ["50vw", `${Math.random() * 100}vw`],
                    rotate: [0, Math.random() * 360],
                    opacity: [1, 1, 0],
                  }}
                  transition={{
                    duration: Math.random() * 2 + 1.5,
                    ease: "easeOut",
                  }}
                  className="absolute w-3 h-3 rounded-sm"
                  style={{
                    backgroundColor: ["#6B54FB", "#A67DE5", "#02AD54", "#FEB923", "#FE8053"][i % 5],
                  }}
                />
              ))}
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-start justify-center w-full max-w-7xl p-4 max-h-[90vh] overflow-y-auto">
              {/* Left Card: Job Published Successfully */}
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-brand-border relative overflow-hidden flex flex-col justify-between shrink-0"
              >
                <div className="space-y-4">
                  <div className="w-14 h-14 bg-brand-success-bg border border-green-200 rounded-full flex items-center justify-center mx-auto md:mx-0 shadow-inner text-brand-cta">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div className="space-y-2 text-center md:text-left">
                    <h3 className="text-lg md:text-xl font-extrabold text-brand-text-primary">
                      🎉 Job Published Successfully!
                    </h3>
                    <p className="text-xs text-brand-text-muted">
                      Công việc của bạn đã được duyệt và đăng tải công khai dưới trạng thái{" "}
                      <span className="text-brand-cta font-bold">OPEN</span>.
                    </p>
                  </div>

                  {suggestion && (
                    <div className="bg-slate-50 border border-brand-border rounded-2xl p-4 text-left space-y-3">
                      <div>
                        <span className="text-[10px] text-brand-text-light uppercase tracking-wider block font-semibold">
                          Title
                        </span>
                        <span className="text-xs font-bold text-brand-text-primary">
                          {suggestion.suggestedTitle}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-brand-border">
                        <div>
                          <span className="text-[10px] text-brand-text-light uppercase tracking-wider block font-semibold">
                            Budget Range
                          </span>
                          <span className="text-xs font-bold text-brand-text-primary">
                            ${suggestion.suggestedBudgetMin} - ${suggestion.suggestedBudgetMax}{" "}
                            {suggestion.currency}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-brand-text-light uppercase tracking-wider block font-semibold">
                            Timeline
                          </span>
                          <span className="text-xs font-bold text-brand-text-primary">
                            {suggestion.suggestedTimelineDays} ngày
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 text-left">
                    <h4 className="text-xs font-bold text-brand-text-primary">Next Steps:</h4>
                    <ul className="text-[11px] text-brand-text-muted space-y-1 list-disc list-inside">
                      <li>Xem chi tiết trang Job Post để theo dõi hồ sơ ứng tuyển.</li>
                      <li>Nhận các Proposals từ các Freelancer hàng đầu.</li>
                      <li>Trao đổi và phỏng vấn trực tiếp các ứng viên phù hợp.</li>
                    </ul>
                  </div>
                </div>

                <div className="space-y-3 pt-4">
                  <button
                    onClick={() => {
                      setShowRecommendations((prev) => !prev);
                      if (showRecommendations) {
                        setSelectedExpertDetail(null);
                      }
                    }}
                    className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition-all active:scale-95 border ${
                      showRecommendations
                        ? "bg-indigo-50 border-brand-primary text-brand-primary shadow-inner"
                        : "bg-brand-primary hover:bg-brand-accent-purple text-white border-transparent shadow-sm"
                    }`}
                  >
                    <Sparkles className={`w-4 h-4 ${showRecommendations ? "text-brand-primary animate-pulse" : "text-white"}`} />
                    <span>{showRecommendations ? "Ẩn đề xuất Expert" : "Xem đề xuất Expert phù hợp"}</span>
                  </button>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowPublishSuccess(false)}
                      className="flex-1 bg-white hover:bg-slate-50 border border-brand-border rounded-xl py-2 text-[11px] font-bold text-brand-text-muted transition-all active:scale-95 flex items-center justify-center space-x-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Job Detail</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowPublishSuccess(false);
                        handleReset();
                      }}
                      className="flex-1 bg-white hover:bg-slate-50 border border-brand-border rounded-xl py-2 text-[11px] font-bold text-brand-text-muted transition-all active:scale-95 flex items-center justify-center space-x-1.5"
                    >
                      <span>Go to My Jobs</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* Middle Card: AI Expert Recommendations (separate card) */}
              <AnimatePresence>
                {showRecommendations && (
                  <motion.div
                    initial={{ x: 30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 30, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="w-full md:w-[380px] shrink-0 max-h-[650px]"
                  >
                    {suggestion && suggestion.jobId && (
                      <Suspense fallback={
                        <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-2xl text-xs text-brand-text-muted">
                          Loading recommendations...
                        </div>
                      }>
                        <ExpertMatchingPanel 
                          jobId={suggestion.jobId} 
                          onInviteSuccess={handleInviteSuccess} 
                          onSelectExpertForDetail={setSelectedExpertDetail}
                        />
                      </Suspense>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Right Card: Selected Expert Detail Panel (separate card) */}
              <AnimatePresence>
                {showRecommendations && selectedExpertDetail && (
                  <motion.div
                    initial={{ x: 30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 30, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="w-full md:w-[360px] bg-white rounded-3xl border border-brand-border shadow-2xl overflow-hidden flex flex-col shrink-0 max-h-[650px] relative"
                  >
                    {/* Header */}
                    <div className="px-5 py-4 border-b border-brand-border bg-slate-50/50 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
                        <h4 className="text-xs font-extrabold text-brand-text-primary uppercase tracking-wider">
                          Chi tiết Expert
                        </h4>
                      </div>
                      <button
                        onClick={() => setSelectedExpertDetail(null)}
                        className="text-[10px] text-brand-text-light hover:text-brand-text-primary font-extrabold p-1 rounded hover:bg-slate-100 transition-all uppercase tracking-wider"
                      >
                        Đóng
                      </button>
                    </div>

                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto p-5 space-y-4">
                      {/* Avatar, Name, Title */}
                      <div className="flex flex-col items-center text-center space-y-2 pb-3 border-b border-slate-100">
                        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-brand-primary to-brand-secondary flex items-center justify-center text-white text-lg font-bold shadow-md">
                          {selectedExpertDetail.expertName.split(" ").slice(-2).map(n => n[0]).join("")}
                        </div>
                        <div>
                          <h5 className="text-xs font-bold text-brand-text-primary">
                            {selectedExpertDetail.expertName}
                          </h5>
                          <p className="text-[10px] text-brand-text-muted font-semibold">
                            {selectedExpertDetail.expertTitle}
                          </p>
                        </div>
                        <div className="flex items-center space-x-1.5 mt-1">
                          <span className="flex items-center text-[9px] font-bold text-amber-500 bg-amber-50 border border-amber-100 rounded px-1.5 py-0.5">
                            <Star className="w-3 h-3 fill-current mr-0.5" />
                            {selectedExpertDetail.expertRating.toFixed(1)}
                          </span>
                          <span className="text-[9px] text-emerald-600 bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 font-bold">
                            Match {selectedExpertDetail.totalScore}%
                          </span>
                        </div>
                      </div>

                      {/* Professional Stats */}
                      <div className="grid grid-cols-2 gap-2 text-left">
                        <div className="bg-slate-50 border border-brand-border rounded-xl p-2.5">
                          <span className="text-[9px] text-brand-text-light uppercase tracking-wider block font-semibold mb-0.5">
                            Dự án đã làm
                          </span>
                          <span className="text-xs font-bold text-brand-text-primary">
                            {selectedExpertDetail.completedProjects} dự án
                          </span>
                        </div>
                        <div className="bg-slate-50 border border-brand-border rounded-xl p-2.5">
                          <span className="text-[9px] text-brand-text-light uppercase tracking-wider block font-semibold mb-0.5">
                            Tỉ lệ phản hồi
                          </span>
                          <span className="text-xs font-bold text-brand-text-primary">
                            98% (&lt; 1h)
                          </span>
                        </div>
                        <div className="bg-slate-50 border border-brand-border rounded-xl p-2.5">
                          <span className="text-[9px] text-brand-text-light uppercase tracking-wider block font-semibold mb-0.5">
                            Mức giá tham khảo
                          </span>
                          <span className="text-xs font-bold text-brand-text-primary">
                            $35 - $45 / giờ
                          </span>
                        </div>
                        <div className="bg-slate-50 border border-brand-border rounded-xl p-2.5">
                          <span className="text-[9px] text-brand-text-light uppercase tracking-wider block font-semibold mb-0.5">
                            Trạng thái
                          </span>
                          <span className="text-xs font-bold text-emerald-600">
                            Sẵn sàng làm việc
                          </span>
                        </div>
                      </div>

                      {/* AI Matching Explanation */}
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-text-primary block uppercase tracking-wider">
                          Đánh giá độ phù hợp từ AI
                        </span>
                        <div className="bg-indigo-50/50 border border-brand-primary/10 rounded-xl p-3">
                          <p className="text-[11px] leading-relaxed text-brand-text-muted font-medium">
                            {selectedExpertDetail.explanation}
                          </p>
                        </div>
                      </div>

                      {/* Core Skills */}
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-text-primary block uppercase tracking-wider">
                          Kỹ năng nổi bật
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {["Python", "Deep Learning", "PyTorch", "RAG", "OpenAI API", "API Integration", "LangChain", "Vector DB"].map((skill) => (
                            <span key={skill} className="text-[9px] bg-slate-100 border border-slate-200 text-brand-text-muted px-2 py-0.5 rounded font-semibold">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Client Feedback */}
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-text-primary block uppercase tracking-wider">
                          Đánh giá gần đây từ khách hàng
                        </span>
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-1 text-left">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-bold text-brand-text-primary">Shop Mỹ Phẩm Hana</span>
                            <span className="text-[9px] text-brand-text-light">5.0 ⭐</span>
                          </div>
                          <p className="text-[10px] text-brand-text-muted italic leading-relaxed">
                            "Expert làm việc rất chuyên nghiệp, hoàn thành đúng hạn và hỗ trợ RAG chatbot hoạt động cực kỳ mượt mà. Sẽ tiếp tục hợp tác."
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer Call to Action */}
                    <div className="p-4 border-t border-brand-border bg-slate-50/50">
                      <button
                        onClick={() => {
                          handleInviteSuccess(selectedExpertDetail.expertName);
                          setSelectedExpertDetail(null);
                        }}
                        className="w-full bg-brand-primary hover:bg-brand-accent-purple text-white text-xs font-bold py-2.5 rounded-xl transition-all active:scale-95 shadow-sm text-center"
                      >
                        Mời nhận việc ngay
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Invite Success Dialog */}
      <AnimatePresence>
        {showInviteSuccess && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-md select-none">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-brand-border flex flex-col items-center text-center space-y-5"
            >
              <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center text-emerald-500 shadow-inner relative">
                <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
                <CheckCircle2 className="w-10 h-10 relative z-10" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-brand-text-primary">
                  Mời nhận việc thành công!
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed">
                  Lời mời nhận việc đã được gửi tới Expert <span className="font-bold text-brand-primary">{invitedExpert}</span>. Hệ thống sẽ thông báo ngay khi ứng viên phản hồi.
                </p>
              </div>

              <button
                onClick={() => setShowInviteSuccess(false)}
                className="w-full bg-brand-primary hover:bg-brand-accent-purple text-white text-xs font-bold py-2.5 rounded-xl transition-all active:scale-95 shadow-sm"
              >
                Đồng ý
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
