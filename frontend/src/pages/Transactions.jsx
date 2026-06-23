import React, { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { formatINR, categoryColor, CATEGORY_COLORS } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Upload, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

const CATS = Object.keys(CATEGORY_COLORS);

export default function Transactions() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), description: "", amount: "", type: "expense", category: "" });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  const load = async () => {
    const params = {};
    if (filter !== "all") params.category = filter;
    if (search) params.search = search;
    const { data } = await api.get("/transactions", { params });
    setItems(data);
  };
  useEffect(() => { load(); }, [filter]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [search]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/transactions", { ...form, amount: Number(form.amount), category: form.category || null });
      toast.success("Transaction added · AI categorized");
      setOpen(false);
      setForm({ date: new Date().toISOString().slice(0, 10), description: "", amount: "", type: "expense", category: "" });
      load();
    } catch (e) { toast.error("Failed to add"); }
    setBusy(false);
  };

  const del = async (id) => {
    await api.delete(`/transactions/${id}`);
    toast.success("Deleted");
    load();
  };

  const importCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      toast.info("Importing and AI-categorizing...");
      const { data } = await api.post("/transactions/import-csv", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success(`Imported ${data.imported} transactions`);
      load();
    } catch (err) { toast.error(err.response?.data?.detail || "Import failed"); }
    e.target.value = "";
  };

  return (
    <div className="space-y-8" data-testid="transactions-root">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Activity</div>
          <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">Transactions</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={importCsv} data-testid="csv-input" />
          <Button data-testid="btn-import-csv" variant="outline" className="rounded-full" onClick={() => fileRef.current?.click()}>
            <Upload className="w-4 h-4 mr-2" /> Import CSV
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-transaction" className="rounded-full bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" /> Add transaction
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl sm:max-w-md">
              <DialogHeader><DialogTitle className="font-display font-light text-2xl">New transaction</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Date</Label>
                    <Input data-testid="tx-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required className="mt-1.5" />
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                      <SelectTrigger data-testid="tx-type" className="mt-1.5"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="expense">Expense</SelectItem><SelectItem value="income">Income</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Input data-testid="tx-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Swiggy Order" required className="mt-1.5" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Amount (₹)</Label>
                    <Input data-testid="tx-amount" type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required className="mt-1.5" />
                  </div>
                  <div>
                    <Label>Category <span className="text-xs text-slate-400">(AI auto)</span></Label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger data-testid="tx-category" className="mt-1.5"><SelectValue placeholder="Auto" /></SelectTrigger>
                      <SelectContent>{CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button data-testid="tx-submit" type="submit" disabled={busy} className="rounded-full bg-blue-600 hover:bg-blue-700">{busy ? "Saving..." : "Save"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="p-4 rounded-3xl border-slate-100">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input data-testid="tx-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transactions..." className="pl-9 rounded-xl h-10" />
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger data-testid="tx-filter" className="w-[180px] rounded-xl h-10"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="rounded-3xl border-slate-100 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">No transactions match. Add one or import a CSV.</div>
        ) : (
          <div data-testid="transactions-list">
            {items.map((t) => (
              <div key={t.id} className="flex items-center gap-4 px-6 py-4 border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                <div className="w-10 h-10 rounded-2xl grid place-items-center text-xs font-semibold" style={{ backgroundColor: categoryColor(t.category) + "20", color: categoryColor(t.category) }}>
                  {t.category.slice(0, 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{t.description}</div>
                  <div className="text-xs text-slate-500">{t.category} · {t.date} · {t.source}</div>
                </div>
                <div className={`font-numeric text-base font-medium ${t.type === "income" ? "text-emerald-600" : "text-slate-900"}`}>
                  {t.type === "income" ? "+" : "-"}{formatINR(t.amount)}
                </div>
                <Button data-testid={`btn-delete-${t.id}`} variant="ghost" size="icon" onClick={() => del(t.id)} className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
