import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatINR, categoryColor } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, LineChart, Line, Legend } from "recharts";

export default function Analytics() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/analytics/summary").then(({ data }) => setS(data)); }, []);
  if (!s) return <div className="text-slate-500">Loading...</div>;

  return (
    <div className="space-y-8" data-testid="analytics-root">
      <div>
        <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Deep dive</div>
        <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">Analytics</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="p-5 rounded-3xl border-slate-100">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">This month</div>
          <div className="font-numeric text-3xl font-light mt-2">{formatINR(s.monthly_spending)}</div>
          <div className="text-xs text-slate-500 mt-1">spent</div>
        </Card>
        <Card className="p-5 rounded-3xl border-slate-100">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Income</div>
          <div className="font-numeric text-3xl font-light mt-2 text-emerald-600">{formatINR(s.monthly_income)}</div>
        </Card>
        <Card className="p-5 rounded-3xl border-slate-100">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Saved</div>
          <div className="font-numeric text-3xl font-light mt-2">{formatINR(s.monthly_savings)}</div>
        </Card>
        <Card className="p-5 rounded-3xl border-slate-100">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Savings rate</div>
          <div className="font-numeric text-3xl font-light mt-2">{s.savings_rate}%</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6 rounded-3xl border-slate-100">
          <div className="font-display text-xl mb-5">Category breakdown</div>
          {s.category_breakdown.length === 0 ? (
            <div className="text-sm text-slate-500 text-center py-10">No expenses this month yet.</div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={s.category_breakdown} dataKey="amount" nameKey="category" innerRadius={60} outerRadius={100} paddingAngle={2}>
                    {s.category_breakdown.map((c) => <Cell key={c.category} fill={categoryColor(c.category)} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-6 rounded-3xl border-slate-100">
          <div className="font-display text-xl mb-5">Income vs Expense — 6 months</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.trend}>
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="income" fill="#10b981" radius={[8, 8, 0, 0]} />
                <Bar dataKey="expense" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-6 rounded-3xl border-slate-100">
        <div className="font-display text-xl mb-5">Spending trend</div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={s.trend}>
              <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" />
              <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
              <Line type="monotone" dataKey="expense" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
