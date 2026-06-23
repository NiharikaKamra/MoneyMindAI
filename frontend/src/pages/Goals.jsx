import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatINR } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Target, Trash2, Plane, Home, Laptop, ShieldCheck, GraduationCap } from "lucide-react";
import { toast } from "sonner";

const ICONS = { target: Target, vacation: Plane, home: Home, laptop: Laptop, emergency: ShieldCheck, education: GraduationCap };

export default function Goals() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", target_amount: "", current_amount: "0", target_date: "", icon: "target" });

  const load = async () => { const { data } = await api.get("/goals"); setItems(data); };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await api.post("/goals", { ...form, target_amount: Number(form.target_amount), current_amount: Number(form.current_amount || 0) });
    toast.success("Goal created");
    setOpen(false);
    setForm({ name: "", target_amount: "", current_amount: "0", target_date: "", icon: "target" });
    load();
  };

  const addContribution = async (g) => {
    const v = prompt(`Add to "${g.name}" (₹):`);
    if (!v) return;
    const amt = Number(v);
    if (!amt) return;
    await api.patch(`/goals/${g.id}`, { current_amount: g.current_amount + amt });
    toast.success("Updated");
    load();
  };

  const del = async (id) => { await api.delete(`/goals/${id}`); toast.success("Removed"); load(); };

  return (
    <div className="space-y-8" data-testid="goals-root">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Future you</div>
          <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">Goals</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button data-testid="btn-add-goal" className="rounded-full bg-blue-600 hover:bg-blue-700"><Plus className="w-4 h-4 mr-2" /> New goal</Button></DialogTrigger>
          <DialogContent className="rounded-2xl sm:max-w-md">
            <DialogHeader><DialogTitle className="font-display font-light text-2xl">New goal</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div><Label>Goal name</Label><Input data-testid="goal-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Emergency Fund" className="mt-1.5" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Target (₹)</Label><Input data-testid="goal-target" type="number" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value })} required className="mt-1.5" /></div>
                <div><Label>Saved so far</Label><Input data-testid="goal-current" type="number" value={form.current_amount} onChange={(e) => setForm({ ...form, current_amount: e.target.value })} className="mt-1.5" /></div>
              </div>
              <div><Label>Target date</Label><Input data-testid="goal-date" type="date" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} required className="mt-1.5" /></div>
              <DialogFooter><Button data-testid="goal-submit" type="submit" className="rounded-full bg-blue-600 hover:bg-blue-700">Save</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {items.length === 0 ? (
        <Card className="p-12 rounded-3xl border-slate-100 text-center">
          <Target className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <div className="font-display text-2xl text-slate-900">Set your first goal</div>
          <div className="text-sm text-slate-500 mt-2">Emergency fund · Vacation · New laptop — any milestone you're saving for.</div>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5" data-testid="goals-list">
          {items.map((g) => {
            const Icon = ICONS[g.icon] || Target;
            const pct = Math.min(100, (g.current_amount / g.target_amount) * 100);
            const remaining = Math.max(0, g.target_amount - g.current_amount);
            const today = new Date();
            const target = new Date(g.target_date);
            const months = Math.max(1, Math.round((target - today) / (1000 * 60 * 60 * 24 * 30)));
            const perMonth = remaining / months;
            return (
              <Card key={g.id} className="p-6 rounded-3xl border-slate-100">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 grid place-items-center"><Icon className="w-5 h-5" /></div>
                    <div>
                      <div className="font-display font-medium text-lg">{g.name}</div>
                      <div className="text-xs text-slate-500">by {g.target_date}</div>
                    </div>
                  </div>
                  <Button data-testid={`btn-delete-goal-${g.id}`} variant="ghost" size="icon" onClick={() => del(g.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></Button>
                </div>
                <div className="mt-5">
                  <div className="flex items-baseline justify-between">
                    <div className="font-numeric text-2xl font-light">{formatINR(g.current_amount)}</div>
                    <div className="text-sm text-slate-500">of {formatINR(g.target_amount)}</div>
                  </div>
                  <div className="mt-3 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500" style={{ width: `${pct}%` }}></div>
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    {pct.toFixed(0)}% complete · Save ~{formatINR(Math.round(perMonth))}/month for {months} months
                  </div>
                </div>
                <Button data-testid={`btn-contribute-${g.id}`} variant="outline" onClick={() => addContribution(g)} className="rounded-full mt-4 w-full">+ Add contribution</Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
