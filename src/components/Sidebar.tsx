import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  MessageSquare,
  Sparkles,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  FolderKanban,
  UserCheck,
  FileText,
  FileSignature,
  Receipt,
  Heart,
  HelpCircle,
  Crown,
  Trash2,
  Clock,
  Zap,
  Pin,
  Edit2,
} from "lucide-react";
import type { ChatSession } from "../types";

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onNewSession: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  width?: number;
  onTogglePinSession: (sessionId: string) => void;
  onRenameSession: (sessionId: string, newTitle: string) => void;
}

const SessionItem: React.FC<{
  session: ChatSession;
  isActive: boolean;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onTogglePinSession: (sessionId: string) => void;
  onRenameSession: (sessionId: string, newTitle: string) => void;
}> = React.memo(({
  session,
  isActive,
  onSelectSession,
  onDeleteSession,
  onTogglePinSession,
  onRenameSession,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(session.title);

  useEffect(() => {
    setEditTitle(session.title);
  }, [session.title]);

  const handleSaveRename = () => {
    if (editTitle.trim()) {
      onRenameSession(session.id, editTitle.trim());
    }
    setIsEditing(false);
  };

  const getStatusBadge = (status: ChatSession["status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="text-[8px] bg-amber-50 text-amber-600 font-bold px-1.5 py-0.5 rounded border border-amber-200 leading-none">
            Draft
          </span>
        );
      case "draft_created":
        return (
          <span className="text-[8px] bg-blue-50 text-blue-600 font-bold px-1.5 py-0.5 rounded border border-blue-200 leading-none">
            Created
          </span>
        );
      case "published":
        return (
          <span className="text-[8px] bg-green-50 text-green-600 font-bold px-1.5 py-0.5 rounded border border-green-200 leading-none">
            Published
          </span>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.15 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelectSession(session.id)}
      className={`relative flex flex-col gap-1.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-150 ${
        isActive
          ? "bg-[#E7E6FD] border border-brand-primary/30 shadow-sm"
          : "hover:bg-slate-100 border border-transparent"
      }`}
    >
      {/* Active indicator bar */}
      {isActive && (
        <div className="absolute left-0 top-2 bottom-2 w-1 bg-brand-primary rounded-r-full" />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${
              isActive
                ? "bg-brand-primary text-white"
                : "bg-slate-100 text-brand-text-light"
            }`}
          >
            <Zap className="w-3 h-3" />
          </div>
          
          {isEditing ? (
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleSaveRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveRename();
                if (e.key === "Escape") setIsEditing(false);
              }}
              onClick={(e) => e.stopPropagation()}
              autoFocus
              className="text-xs font-semibold bg-white border border-brand-primary rounded px-1.5 py-0.5 outline-none w-full shadow-sm text-brand-text-primary"
            />
          ) : (
            <div className="flex items-center min-w-0 flex-1 group/title">
              <span
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setIsEditing(true);
                  setEditTitle(session.title);
                }}
                className={`text-xs font-semibold truncate cursor-text ${
                  isActive ? "text-brand-primary" : "text-brand-text-primary"
                }`}
                title="Double click to rename"
              >
                {session.title}
              </span>
              {isHovered && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditing(true);
                    setEditTitle(session.title);
                  }}
                  className="ml-1 text-brand-text-light hover:text-brand-primary opacity-0 group-hover/title:opacity-100 transition-opacity p-0.5"
                >
                  <Edit2 className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          )}
        </div>
        {getStatusBadge(session.status)}
      </div>

      <div className="flex items-center justify-between pl-8">
        <div className="flex items-center gap-1.5 text-[9px] text-brand-text-light">
          <Clock className="w-2.5 h-2.5" />
          <span>{session.lastMessageAt}</span>
          <span>•</span>
          <span>{session.messageCount} msgs</span>
          {session.isPinned && (
            <>
              <span>•</span>
              <span className="text-brand-primary font-semibold flex items-center gap-0.5 text-[8px]">
                <Pin className="w-2.5 h-2.5 fill-brand-primary" />
                Pinned
              </span>
            </>
          )}
        </div>

        {/* Actions panel */}
        <div className="flex items-center space-x-1">
          {/* Pin/Unpin button */}
          {(isHovered || session.isPinned) && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTogglePinSession(session.id);
              }}
              className={`p-1 rounded transition-colors cursor-pointer ${
                session.isPinned
                  ? "text-brand-primary hover:bg-indigo-50"
                  : "text-brand-text-light hover:bg-slate-100 hover:text-brand-text-primary"
              }`}
              title={session.isPinned ? "Unpin session" : "Pin session"}
            >
              <Pin 
                className="w-3 h-3" 
                style={{ 
                  transform: session.isPinned ? 'none' : 'rotate(45deg)',
                  fill: session.isPinned ? 'currentColor' : 'none'
                }} 
              />
            </button>
          )}

          {/* Delete button */}
          {isHovered && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteSession(session.id);
              }}
              className="p-1 hover:bg-red-50 rounded text-brand-text-light hover:text-red-500 transition-colors cursor-pointer"
              title="Delete session"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
});

export const Sidebar: React.FC<SidebarProps> = React.memo(({
  sessions,
  activeSessionId,
  onNewSession,
  onSelectSession,
  onDeleteSession,
  width = 256,
  onTogglePinSession,
  onRenameSession,
}) => {
  const [isNavExpanded, setIsNavExpanded] = useState(false);

  // Memoize sorted sessions to avoid re-sorting on every render
  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0)),
    [sessions]
  );

  const navItems = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "My Projects", icon: FolderKanban },
    { label: "Saved Talents", icon: UserCheck },
    { label: "Proposals", icon: FileText },
    { label: "Contracts", icon: FileSignature },
    { label: "Invoices", icon: Receipt },
    { label: "Favorites", icon: Heart },
  ];



  return (
    <aside 
      style={{ width }}
      className="flex-shrink-0 bg-brand-bg-sidebar flex flex-col justify-between select-none h-[calc(100vh-4rem)]"
    >
      {/* Header */}
      <div className="p-4 border-b border-brand-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-primary" />
            <span className="font-bold text-sm text-brand-text-primary">AI Sessions</span>
          </div>
          <span className="text-[10px] bg-brand-success-bg text-[#15803D] font-bold px-1.5 py-0.5 rounded-full border border-green-200 leading-none">
            {sessions.length}
          </span>
        </div>

        {/* New Chat Button */}
        <button
          onClick={onNewSession}
          className="w-full flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-accent-purple text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all active:scale-95 shadow-sm hover:shadow-md"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      {/* Session List */}
      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10 px-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 border border-brand-border flex items-center justify-center text-slate-400 mb-3 shadow-inner">
              <MessageSquare className="w-5 h-5" />
            </div>
            <p className="text-xs text-brand-text-muted leading-relaxed">
              No sessions yet. Start a new chat to create your first AI-assisted job draft.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {sortedSessions.map((session) => (
              <SessionItem
                key={session.id}
                session={session}
                isActive={session.id === activeSessionId}
                onSelectSession={onSelectSession}
                onDeleteSession={onDeleteSession}
                onTogglePinSession={onTogglePinSession}
                onRenameSession={onRenameSession}
              />
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Bottom Section */}
      <div className="border-t border-brand-border">
        {/* Collapsible Navigation */}
        <div className="px-3 pt-3">
          <button
            onClick={() => setIsNavExpanded(!isNavExpanded)}
            className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary transition-colors"
          >
            <span>Navigation</span>
            {isNavExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          <AnimatePresence>
            {isNavExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="overflow-hidden"
              >
                <div className="space-y-0.5 pb-2">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        className="w-full flex items-center space-x-2.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-brand-text-muted hover:text-brand-text-primary hover:bg-slate-100 transition-all"
                      >
                        <Icon className="w-3.5 h-3.5 text-brand-text-light" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Pro Banner */}
        <div className="p-3">
          <div className="bg-[#EEF1FE] rounded-xl p-3 border border-[#D5DCFD] relative overflow-hidden shadow-sm">
            <div className="absolute -right-6 -bottom-6 w-16 h-16 bg-brand-primary/10 rounded-full blur-md" />
            <h4 className="text-[11px] font-bold text-brand-text-primary flex items-center gap-1">
              <Crown className="w-3 h-3 text-brand-primary fill-brand-primary" />
              AI-Powered Matching
            </h4>
            <p className="text-[10px] text-brand-text-muted mt-0.5 leading-relaxed">
              Get matched with top freelancers.
            </p>
            <button className="w-full mt-2 bg-white hover:bg-slate-50 text-brand-primary text-[10px] font-bold py-1.5 px-3 rounded-lg border border-brand-primary/30 transition-all shadow-sm active:scale-95">
              Upgrade to Pro
            </button>
          </div>
        </div>

        {/* Help */}
        <div className="px-3 pb-3">
          <a
            href="#help"
            className="flex items-center justify-between p-2 rounded-lg text-brand-text-muted hover:text-brand-text-primary hover:bg-slate-100 text-[11px] font-medium transition-all"
          >
            <div className="flex items-center space-x-2">
              <HelpCircle className="w-3.5 h-3.5 text-brand-text-light" />
              <span>Help Center</span>
            </div>
            <ChevronRight className="w-3 h-3 text-brand-text-light" />
          </a>
        </div>
      </div>
    </aside>
  );
});
