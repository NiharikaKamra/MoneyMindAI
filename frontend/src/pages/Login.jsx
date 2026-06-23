import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await login(email, password);
    setBusy(false);
    if (res.ok) {
      toast.success("Welcome back!");
      nav(loc.state?.from?.pathname || "/app/dashboard", { replace: true });
    } else {
      setErr(res.error);
    }
  };

  const useDemo = () => { setEmail("admin@moneymind.ai"); setPassword("Admin@12345"); };

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-slate-50">
      <div className="hidden md:flex relative bg-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/30 via-transparent to-emerald-500/20"></div>
        <div className="relative p-12 flex flex-col h-full">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 grid place-items-center font-display font-semibold">M</div>
            <span className="font-display font-semibold tracking-tight">MoneyMind</span>
          </Link>
          <div className="mt-auto max-w-md">
            <h2 className="font-display font-light text-4xl tracking-tight leading-tight">"My savings rate went from 4% to 22% in three months."</h2>
            <div className="mt-6 text-slate-300 text-sm">— A MoneyMind user, Bengaluru</div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="md:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-blue-600 grid place-items-center text-white font-display font-semibold">M</div>
            <span className="font-display font-semibold tracking-tight">MoneyMind</span>
          </Link>
          <h1 className="font-display font-light text-4xl tracking-tight text-slate-900">Welcome back</h1>
          <p className="text-slate-500 mt-2">Sign in to continue your financial journey.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input data-testid="login-email" id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1.5 h-11 rounded-xl" placeholder="you@example.com" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input data-testid="login-password" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1.5 h-11 rounded-xl" placeholder="••••••••" />
            </div>
            {err && <div data-testid="login-error" className="text-sm text-rose-600 bg-rose-50 px-3 py-2 rounded-lg">{err}</div>}
            <Button data-testid="login-submit" type="submit" disabled={busy} className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700">
              {busy ? "Signing in..." : "Sign in"}
            </Button>
            <Button type="button" variant="outline" onClick={useDemo} className="w-full h-11 rounded-xl" data-testid="login-demo-btn">
              Use demo account
            </Button>
          </form>

          <div className="mt-6 text-sm text-slate-500 text-center">
            New here? <Link to="/register" className="text-blue-600 font-medium hover:underline">Create an account</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
