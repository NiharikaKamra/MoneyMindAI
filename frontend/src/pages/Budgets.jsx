import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatINR, categoryColor, CATEGORY_COLORS } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Wand2, Trash2 } from "lucide-react";
import { toast } from "sonner";

const CATS = Object.keys(CATEGORY_COLORS).filter((c) => c !== "Income");

export default function Budgets() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: "", limit: "" });

  const load = async () => { const { data } = await api.get("/budgets"); setItems(data); };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await api.post("/budgets", { ...form, limit: Number(form.limit) });
    toast.success("Budget saved");
    setOpen(false); setForm({ category: "", limit: "" }); load();
  };
  const del = async (id) => { await api.delete(`/budgets/${id}`); toast.success("Removed"); load(); };
  const auto = async () => {
    const { data } = await api.post("/budgets/auto-generate");
    toast.success(`Created ${data.created} smart budgets`);
    load();
  };

  return (
    <div className="space-y-8" data-testid="budgets-root">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Plan</div>
          <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">Budgets</h1>
        </div>
        <div className="flex gap-2">
          <Button data-testid="btn-auto-budget" onClick={auto} variant="outline" className="rounded-full"><Wand2 className="w-4 h-4 mr-2" /> Smart generate</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="btn-add-budget" className="rounded-full bg-blue-600 hover:bg-blue-700"><Plus className="w-4 h-4 mr-2" /> New budget</Button></DialogTrigger>
            <DialogContent className="rounded-2xl sm:max-w-md">
              <DialogHeader><DialogTitle className="font-display font-light text-2xl">New budget</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger data-testid="budget-category" className="mt-1.5"><SelectValue placeholder="Choose" /></SelectTrigger>
                    <SelectContent>{CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Monthly limit (₹)</Label>
                  <Input data-testid="budget-limit" type="number" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} required className="mt-1.5" />
                </div>
                <DialogFooter><Button data-testid="budget-submit" type="submit" className="rounded-full bg-blue-600 hover:bg-blue-700">Save</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {items.length === 0 ? (
        <Card className="p-12 rounded-3xl border-slate-100 text-center">
          <div className="font-display text-2xl text-slate-900">No budgets yet</div>
          <div className="text-sm text-slate-500 mt-2">Click <strong>Smart generate</strong> to create budgets from your spending history.</div>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5" data-testid="budgets-list">
          {items.map((b) => {
            const pct = Math.min(100, (b.spent / b.limit) * 100);
            const over = b.spent > b.limit;
            return (
              <Card key={b.id} className="p-6 rounded-3xl border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl grid place-items-center text-xs font-semibold" style={{ backgroundColor: categoryColor(b.category) + "20", color: categoryColor(b.category) }}>{b.category.slice(0, 1)}</div>
                    <div>
                      <div className="font-display font-medium text-lg">{b.category}</div>
                      <div className="text-xs text-slate-500">Monthly</div>
                    </div>
                  </div>
                  <Button data-testid={`btn-delete-budget-${b.id}`} variant="ghost" size="icon" onClick={() => del(b.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></Button>
                </div>
                <div className="mt-5 flex items-baseline justify-between">
                  <div className="font-numeric text-2xl font-light">{formatINR(b.spent)}</div>
                  <div className="text-sm text-slate-500">of {formatINR(b.limit)}</div>
                </div>
                <div className="mt-3 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${over ? "bg-rose-500" : pct > 80 ? "bg-amber-500" : "bg-blue-600"}`} style={{ width: `${pct}%` }}></div>
                </div>
                <div className={`text-xs mt-2 font-medium ${over ? "text-rose-600" : "text-slate-500"}`}>
                  {over ? `Over by ${formatINR(b.spent - b.limit)}` : `${(100 - pct).toFixed(0)}% remaining`}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
