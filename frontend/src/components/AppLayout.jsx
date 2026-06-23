import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Receipt, BarChart3, Sparkles, PiggyBank, Target, Repeat, MessageCircle, LogOut, Menu, X, Activity, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, id: "nav-dashboard" },
  { to: "/app/transactions", label: "Transactions", icon: Receipt, id: "nav-transactions" },
  { to: "/app/analytics", label: "Analytics", icon: BarChart3, id: "nav-analytics" },
  { to: "/app/insights", label: "AI Insights", icon: Sparkles, id: "nav-insights" },
  { to: "/app/budgets", label: "Budgets", icon: PiggyBank, id: "nav-budgets" },
  { to: "/app/goals", label: "Goals", icon: Target, id: "nav-goals" },
  { to: "/app/subscriptions", label: "Subscriptions", icon: Repeat, id: "nav-subscriptions" },
  { to: "/app/health", label: "Health Score", icon: Activity, id: "nav-health" },
  { to: "/app/assistant", label: "AI Assistant", icon: MessageCircle, id: "nav-assistant" },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const doLogout = async () => { await logout(); nav("/login"); };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 h-14 bg-white/85 backdrop-blur-xl border-b border-slate-100 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-600 grid place-items-center text-white font-display font-semibold text-sm">M</div>
          <span className="font-display font-semibold tracking-tight">MoneyMind</span>
        </div>
        <button data-testid="btn-mobile-menu" onClick={() => setOpen(!open)} className="p-2 rounded-lg hover:bg-slate-100">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside data-testid="nav-sidebar"
        className={`fixed md:sticky top-0 z-30 h-screen w-72 bg-white border-r border-slate-100 flex-shrink-0 transition-transform md:transition-none ${open ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div className="h-full flex flex-col p-6">
          <div className="hidden md:flex items-center gap-3 mb-10">
            <div className="w-9 h-9 rounded-xl bg-blue-600 grid place-items-center text-white font-display font-semibold">M</div>
            <div>
              <div className="font-display font-semibold tracking-tight text-lg">MoneyMind</div>
              <div className="text-xs text-slate-500 -mt-0.5">AI Financial Coach</div>
            </div>
          </div>
          <nav className="mt-14 md:mt-0 flex-1 space-y-1">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} data-testid={n.id}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }>
                <n.icon className="w-4 h-4" />
                <span>{n.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-slate-100 pt-4 mt-4 space-y-2">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="w-8 h-8 rounded-full bg-slate-200 grid place-items-center text-slate-600">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate" data-testid="user-name">{user?.name}</div>
                <div className="text-xs text-slate-500 truncate" data-testid="user-email">{user?.email}</div>
              </div>
            </div>
            <Button data-testid="btn-logout" variant="ghost" onClick={doLogout}
              className="w-full justify-start text-slate-600 hover:text-rose-600">
              <LogOut className="w-4 h-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>
      </aside>

      {open && <div className="md:hidden fixed inset-0 z-20 bg-black/30" onClick={() => setOpen(false)} />}

      <main className="flex-1 min-w-0 pt-14 md:pt-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 md:py-12">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
