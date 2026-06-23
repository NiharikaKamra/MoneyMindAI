import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatINR, categoryColor } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Repeat } from "lucide-react";

export default function Subscriptions() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get("/subscriptions").then(({ data }) => setItems(data)); }, []);
  const monthly = items.reduce((a, b) => a + b.monthly_cost, 0);
  const yearly = monthly * 12;

  return (
    <div className="space-y-8" data-testid="subs-root">
      <div>
        <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Recurring</div>
        <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">Subscriptions</h1>
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        <Card className="p-6 rounded-3xl border-slate-100">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Detected</div>
          <div className="font-numeric text-3xl font-light mt-2">{items.length}</div>
        </Card>
        <Card className="p-6 rounded-3xl border-slate-100">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Monthly outflow</div>
          <div className="font-numeric text-3xl font-light mt-2">{formatINR(monthly)}</div>
        </Card>
        <Card className="p-6 rounded-3xl border-slate-100 bg-amber-50/50">
          <div className="text-xs uppercase tracking-wider text-amber-700 font-semibold">Yearly</div>
          <div className="font-numeric text-3xl font-light mt-2 text-amber-700">{formatINR(yearly)}</div>
        </Card>
      </div>

      {items.length === 0 ? (
        <Card className="p-12 rounded-3xl border-slate-100 text-center">
          <Repeat className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <div className="font-display text-2xl text-slate-900">No subscriptions detected</div>
          <div className="text-sm text-slate-500 mt-2">Add or import enough transactions and we'll spot recurring payments automatically.</div>
        </Card>
      ) : (
        <Card className="rounded-3xl border-slate-100 overflow-hidden" data-testid="subs-list">
          {items.map((s, i) => (
            <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-slate-50 last:border-0">
              <div className="w-10 h-10 rounded-2xl grid place-items-center text-xs font-semibold" style={{ backgroundColor: categoryColor(s.category) + "20", color: categoryColor(s.category) }}>
                {s.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">{s.name}</div>
                <div className="text-xs text-slate-500">{s.category} · last paid {s.last_date}</div>
              </div>
              <div className="text-right">
                <div className="font-numeric text-base font-medium text-slate-900">{formatINR(s.monthly_cost)}/mo</div>
                <div className="text-xs text-slate-500">{formatINR(s.annual_cost)}/yr</div>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
