import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { formatINR, categoryColor } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, TrendingUp, TrendingDown, Wallet, PiggyBank, Activity, ArrowUpRight, Target } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, AreaChart, Area } from "recharts";
import { toast } from "sonner";

const StatCard = ({ label, value, sub, icon: Icon, accent, testid }) => (
  <Card data-testid={testid} className="p-6 rounded-3xl border-slate-100 hover:-translate-y-0.5 transition-all">
    <div className="flex items-center justify-between">
      <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
      <div className={`w-9 h-9 rounded-xl grid place-items-center ${accent || "bg-blue-50 text-blue-600"}`}>
        <Icon className="w-4 h-4" />
      </div>
    </div>
    <div className="font-numeric text-3xl sm:text-4xl font-light text-slate-900 mt-3">{value}</div>
    {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
  </Card>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [health, setHealth] = useState(null);
  const [txs, setTxs] = useState([]);
  const [goals, setGoals] = useState([]);
  const [insights, setInsights] = useState([]);
  const [loadingSeed, setLoadingSeed] = useState(false);

  const load = async () => {
    const [s, h, t, g, i] = await Promise.all([
      api.get("/analytics/summary"),
      api.get("/health-score"),
      api.get("/transactions", { params: { limit: 6 } }),
      api.get("/goals"),
      api.get("/insights"),
    ]);
    setSummary(s.data); setHealth(h.data); setTxs(t.data); setGoals(g.data); setInsights(i.data.insights || []);
  };

  useEffect(() => { load(); }, []);

  const seedDemo = async () => {
    setLoadingSeed(true);
    try {
      const { data } = await api.post("/demo/seed");
      if (data.ok) { toast.success(`Added ${data.inserted} sample transactions`); await load(); }
      else toast.info(data.message || "Already seeded");
    } catch (e) { toast.error("Could not seed demo data"); }
    setLoadingSeed(false);
  };

  if (!summary) return <div className="text-slate-500">Loading...</div>;
  const showEmpty = txs.length === 0;

  return (
    <div className="space-y-8" data-testid="dashboard-root">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Good to see you{user?.name ? `, ${user.name.split(" ")[0]}` : ""}</div>
          <h1 className="font-display font-light text-4xl sm:text-5xl tracking-tight mt-2 text-slate-900">Your money, today.</h1>
        </div>
        {showEmpty && <Button data-testid="btn-seed-demo" onClick={seedDemo} disabled={loadingSeed} className="rounded-full bg-blue-600 hover:bg-blue-700">{loadingSeed ? "Adding..." : "Try with demo data"}</Button>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard testid="card-balance" label="Total Balance" value={formatINR(summary.balance)} sub="All time" icon={Wallet} />
        <StatCard testid="card-spending" label="Monthly Spending" value={formatINR(summary.monthly_spending)}
          sub={summary.spending_change_pct ? `${summary.spending_change_pct > 0 ? "+" : ""}${summary.spending_change_pct}% vs last month` : "—"}
          icon={TrendingDown} accent="bg-rose-50 text-rose-600" />
        <StatCard testid="card-savings" label="Monthly Savings" value={formatINR(summary.monthly_savings)}
          sub={`Savings rate: ${summary.savings_rate}%`} icon={PiggyBank} accent="bg-emerald-50 text-emerald-600" />
        <StatCard testid="card-health" label="Health Score" value={`${health?.score ?? "—"}`}
          sub="Out of 100" icon={Activity} accent="bg-amber-50 text-amber-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-6 rounded-3xl border-slate-100">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Spending Trend</div>
              <div className="font-display text-xl mt-1">Last 6 months</div>
            </div>
            <Link to="/app/analytics"><Button variant="ghost" className="rounded-full text-blue-600">View all <ArrowUpRight className="w-4 h-4 ml-1" /></Button></Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.trend}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="expense" stroke="#3b82f6" strokeWidth={2.5} fill="url(#g1)" name="Expense" />
                <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="Income" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 rounded-3xl border-slate-100 bg-gradient-to-br from-blue-50/40 to-white">
          <div className="flex items-center gap-2 text-blue-700">
            <Sparkles className="w-4 h-4" />
            <div className="text-xs uppercase tracking-wider font-semibold">AI Coach</div>
          </div>
          <div className="font-display text-xl mt-2">Today's insight</div>
          {insights[0] ? (
            <div className="mt-4 text-sm text-slate-700 leading-relaxed" data-testid="dashboard-insight">{insights[0].body}</div>
          ) : (
            <div className="mt-4 text-sm text-slate-500">Add a few transactions to get personalized insights.</div>
          )}
          <Link to="/app/insights"><Button variant="outline" className="mt-5 rounded-full">See all insights</Button></Link>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-6 rounded-3xl border-slate-100">
          <div className="flex items-center justify-between mb-5">
            <div className="font-display text-xl">Recent transactions</div>
            <Link to="/app/transactions"><Button variant="ghost" className="rounded-full text-blue-600 text-sm">View all</Button></Link>
          </div>
          {txs.length === 0 ? (
            <div className="text-sm text-slate-500 py-8 text-center">No transactions yet. Add one or import a CSV from the Transactions page.</div>
          ) : (
            <div className="space-y-1" data-testid="transaction-list">
              {txs.map((t) => (
                <div key={t.id} className="flex items-center gap-4 py-3 border-b border-slate-50 last:border-0">
                  <div className="w-10 h-10 rounded-2xl grid place-items-center" style={{ backgroundColor: categoryColor(t.category) + "20", color: categoryColor(t.category) }}>
                    <span className="text-xs font-semibold">{t.category.slice(0, 1)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">{t.description}</div>
                    <div className="text-xs text-slate-500">{t.category} · {t.date}</div>
                  </div>
                  <div className={`font-numeric text-base font-medium ${t.type === "income" ? "text-emerald-600" : "text-slate-900"}`}>
                    {t.type === "income" ? "+" : "-"}{formatINR(t.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 rounded-3xl border-slate-100">
          <div className="flex items-center justify-between mb-5">
            <div className="font-display text-xl">Goals</div>
            <Link to="/app/goals"><Button variant="ghost" className="rounded-full text-blue-600 text-sm">Manage</Button></Link>
          </div>
          {goals.length === 0 ? (
            <div className="text-sm text-slate-500 py-6 text-center">
              <Target className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              No goals yet. Set one to start tracking progress.
            </div>
          ) : (
            <div className="space-y-4">
              {goals.slice(0, 3).map((g) => {
                const pct = Math.min(100, (g.current_amount / g.target_amount) * 100);
                return (
                  <div key={g.id}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-900">{g.name}</span>
                      <span className="text-slate-500">{pct.toFixed(0)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }}></div>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{formatINR(g.current_amount)} of {formatINR(g.target_amount)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
