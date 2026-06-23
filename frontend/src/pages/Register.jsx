import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", monthly_income: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const payload = { ...form, monthly_income: Number(form.monthly_income || 0) };
    const res = await register(payload);
    setBusy(false);
    if (res.ok) {
      toast.success("Account created. Welcome to MoneyMind!");
      nav("/app/dashboard", { replace: true });
    } else {
      setErr(res.error);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-slate-50">
      <div className="hidden md:flex relative bg-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 via-transparent to-blue-600/30"></div>
        <div className="relative p-12 flex flex-col h-full">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 grid place-items-center font-display font-semibold">M</div>
            <span className="font-display font-semibold tracking-tight">MoneyMind</span>
          </Link>
          <div className="mt-auto max-w-md">
            <h2 className="font-display font-light text-4xl tracking-tight leading-tight">Your AI financial coach is one click away.</h2>
            <p className="mt-4 text-slate-300">Personalized budgets · Money-leak detection · ₹ in plain English.</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="md:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-blue-600 grid place-items-center text-white font-display font-semibold">M</div>
            <span className="font-display font-semibold tracking-tight">MoneyMind</span>
          </Link>
          <h1 className="font-display font-light text-4xl tracking-tight text-slate-900">Create your account</h1>
          <p className="text-slate-500 mt-2">Free forever for personal use.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input data-testid="register-name" id="name" value={form.name} onChange={set("name")} required className="mt-1.5 h-11 rounded-xl" placeholder="Aanya Sharma" />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input data-testid="register-email" id="email" type="email" value={form.email} onChange={set("email")} required className="mt-1.5 h-11 rounded-xl" placeholder="you@example.com" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input data-testid="register-password" id="password" type="password" value={form.password} onChange={set("password")} required minLength={6} className="mt-1.5 h-11 rounded-xl" placeholder="At least 6 characters" />
            </div>
            <div>
              <Label htmlFor="income">Monthly income (₹) <span className="text-slate-400 font-normal">— optional</span></Label>
              <Input data-testid="register-income" id="income" type="number" value={form.monthly_income} onChange={set("monthly_income")} className="mt-1.5 h-11 rounded-xl" placeholder="80000" />
            </div>
            {err && <div data-testid="register-error" className="text-sm text-rose-600 bg-rose-50 px-3 py-2 rounded-lg">{err}</div>}
            <Button data-testid="register-submit" type="submit" disabled={busy} className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700">
              {busy ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <div className="mt-6 text-sm text-slate-500 text-center">
            Already a member? <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
