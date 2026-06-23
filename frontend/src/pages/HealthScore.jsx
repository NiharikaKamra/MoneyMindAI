import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Activity, CheckCircle2 } from "lucide-react";

export default function HealthScore() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get("/health-score").then(({ data }) => setD(data)); }, []);
  if (!d) return <div className="text-slate-500">Loading...</div>;
  const score = d.score;
  const rating = score >= 80 ? "Excellent" : score >= 60 ? "Good" : score >= 40 ? "Fair" : "Needs work";
  const color = score >= 80 ? "#10b981" : score >= 60 ? "#3b82f6" : score >= 40 ? "#f59e0b" : "#ef4444";
  const C = 2 * Math.PI * 90; const offset = C - (score / 100) * C;

  return (
    <div className="space-y-8" data-testid="health-root">
      <div>
        <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Holistic view</div>
        <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">Financial Health</h1>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-8 rounded-3xl border-slate-100 lg:col-span-1 flex flex-col items-center">
          <div className="relative w-56 h-56">
            <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
              <circle cx="100" cy="100" r="90" stroke="#f1f5f9" strokeWidth="14" fill="none" />
              <circle cx="100" cy="100" r="90" stroke={color} strokeWidth="14" fill="none"
                strokeDasharray={C} strokeDashoffset={offset} strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 1s ease" }} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="font-numeric text-6xl font-light text-slate-900" data-testid="health-score-value">{score}</div>
                <div className="text-xs text-slate-500 mt-1">out of 100</div>
              </div>
            </div>
          </div>
          <div className="mt-4 text-lg font-display font-medium" style={{ color }}>{rating}</div>
        </Card>

        <Card className="p-6 rounded-3xl border-slate-100 lg:col-span-2">
          <div className="font-display text-xl mb-5">Breakdown</div>
          <div className="space-y-5">
            {d.breakdown.map((b) => (
              <div key={b.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-900">{b.label}</span>
                  <span className="text-slate-500">{b.score}/100</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${b.score}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6 rounded-3xl border-slate-100 bg-blue-50/40">
        <div className="font-display text-xl mb-4">Tips to improve</div>
        <ul className="space-y-3">
          {d.tips.map((t, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" /> {t}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
