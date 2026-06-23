import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, RefreshCw, TrendingUp, AlertTriangle, Info } from "lucide-react";

const ICONS = { positive: TrendingUp, warning: AlertTriangle, neutral: Info };
const ACCENTS = {
  positive: "bg-emerald-50 text-emerald-700 border-emerald-100",
  warning: "bg-amber-50 text-amber-700 border-amber-100",
  neutral: "bg-blue-50 text-blue-700 border-blue-100",
};

export default function Insights() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/insights");
      setList(data.insights || []);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-8" data-testid="insights-root">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-blue-600 font-semibold flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> Claude Sonnet 4.5</div>
          <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">AI Insights</h1>
          <p className="text-slate-500 mt-2">Plain-English explanations of your spending — refreshed any time.</p>
        </div>
        <Button data-testid="btn-refresh-insights" onClick={load} disabled={loading} variant="outline" className="rounded-full">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} /> Regenerate
        </Button>
      </div>

      {loading && list.length === 0 ? (
        <div className="text-sm text-slate-500">Generating your insights...</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5" data-testid="insights-list">
          {list.map((it, idx) => {
            const Icon = ICONS[it.severity] || Info;
            return (
              <Card key={idx} className={`p-6 rounded-3xl border ${ACCENTS[it.severity] || ACCENTS.neutral} relative overflow-hidden`}>
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-400 to-transparent"></div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/60 grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-display font-medium text-lg text-slate-900">{it.title}</div>
                    <div className="text-sm text-slate-700 mt-2 leading-relaxed">{it.body}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="p-6 rounded-3xl border-slate-100 bg-slate-50/40">
        <div className="text-xs text-slate-500 leading-relaxed">
          <strong className="text-slate-700">Disclaimer:</strong> AI insights and tax-related suggestions are for educational purposes only and do not constitute professional financial, tax, or legal advice.
        </div>
      </Card>
    </div>
  );
}
