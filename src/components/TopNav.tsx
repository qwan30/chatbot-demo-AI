import React from "react";
import { Bell, Briefcase, ChevronDown, User, Wrench } from "lucide-react";

export type ActiveRole = "CLIENT" | "EXPERT";

interface TopNavProps {
  onPostJobClick?: () => void;
  activeRole?: ActiveRole;
  onRoleChange?: (role: ActiveRole) => void;
}

export const TopNav: React.FC<TopNavProps> = React.memo(({ onPostJobClick, activeRole = "CLIENT", onRoleChange }) => {
  const tabs = [
    { name: "Dashboard", active: false },
    { name: "My Jobs", active: false },
    { name: "Messages", active: true, count: 3 },
    { name: "Talents", active: false },
    { name: "Payments", active: false }
  ];

  return (
    <header className="h-16 border-b border-brand-border bg-white flex items-center justify-between px-6 sticky top-0 z-30 select-none">
      {/* Left logo */}
      <div 
        className="flex items-center cursor-pointer select-none" 
        onClick={() => window.location.reload()}
      >
        <img src="/logo.svg" alt="Logo" className="h-10 w-auto object-contain" />
      </div>

      {/* Middle nav links */}
      <nav className="hidden md:flex space-x-8">
        {tabs.map((tab) => (
          <a
            key={tab.name}
            href={`#${tab.name.toLowerCase().replace(" ", "-")}`}
            className={`relative py-5 text-sm font-medium transition-colors ${
              tab.name === "Messages"
                ? "text-brand-primary border-b-2 border-brand-primary"
                : "text-brand-text-muted hover:text-brand-text-primary"
            }`}
          >
            <div className="flex items-center space-x-1.5">
              <span>{tab.name}</span>
              {tab.count !== undefined && (
                <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center justify-center leading-none">
                  {tab.count}
                </span>
              )}
            </div>
          </a>
        ))}
      </nav>

      {/* Right actions */}
      <div className="flex items-center space-x-4">
        {/* Role Toggle Switch */}
        {onRoleChange && (
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 shadow-inner">
            <button
              onClick={() => onRoleChange("CLIENT")}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 ${
                activeRole === "CLIENT"
                  ? "bg-white text-brand-primary shadow-sm border border-brand-primary/20"
                  : "text-brand-text-muted hover:text-brand-text-primary"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Client</span>
            </button>
            <button
              onClick={() => onRoleChange("EXPERT")}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 ${
                activeRole === "EXPERT"
                  ? "bg-white text-brand-accent-purple shadow-sm border border-brand-accent-purple/20"
                  : "text-brand-text-muted hover:text-brand-text-primary"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Expert</span>
            </button>
          </div>
        )}

        {/* Post a Job button — only visible in CLIENT mode */}
        {activeRole === "CLIENT" && (
          <button
            onClick={onPostJobClick}
            className="bg-brand-primary hover:bg-brand-accent-purple text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center space-x-1.5"
          >
            <Briefcase className="w-4 h-4" />
            <span>Post a Job</span>
          </button>
        )}

        {/* Notification Bell */}
        <div className="relative cursor-pointer p-1.5 hover:bg-slate-100 rounded-full transition-colors">
          <Bell className="w-5 h-5 text-brand-text-muted hover:text-brand-text-primary" />
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-brand-primary border border-white text-white text-[9px] font-bold rounded-full flex items-center justify-center leading-none">
            2
          </span>
        </div>

        <div className="h-6 w-px bg-slate-200"></div>

        {/* User profile dropdown */}
        <div className="flex items-center space-x-2.5 cursor-pointer p-1 hover:bg-slate-50 rounded-lg transition-colors group">
          <div className="w-8 h-8 rounded-full bg-slate-300 border border-brand-border overflow-hidden flex items-center justify-center text-sm font-bold text-slate-600 bg-gradient-to-br from-slate-200 to-slate-300">
            NA
          </div>
          <div className="hidden lg:block text-left">
            <p className="text-sm font-semibold text-brand-text-primary leading-none">Nguyễn Anh</p>
            <p className="text-[11px] text-brand-text-muted mt-0.5">
              {activeRole === "EXPERT" ? "Expert" : "Client"}
            </p>
          </div>
          <ChevronDown className="w-4 h-4 text-brand-text-light group-hover:text-brand-text-primary transition-colors" />
        </div>
      </div>
    </header>
  );
});
