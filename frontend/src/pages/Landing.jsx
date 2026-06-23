import React from "react";
import { Link } from "react-router-dom";
import { Sparkles, TrendingUp, Target, MessageCircle, ShieldCheck, ArrowRight, BarChart3, PiggyBank } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  { icon: Sparkles, title: "AI Categorization", body: "Every transaction tagged automatically — Swiggy, Uber, Amazon and more." },
  { icon: TrendingUp, title: "Spending Insights", body: "Plain-English explanations of where your money goes and why." },
  { icon: PiggyBank, title: "Smart Budgets", body: "Personalized budgets generated from your real spending history." },
  { icon: Target, title: "Goal Planning", body: "Emergency fund, vacation, new laptop — track every milestone." },
  { icon: MessageCircle, title: "AI Coach Chat", body: "Ask anything: 'Can I afford a ₹40,000 phone?' Get personalized answers." },
  { icon: ShieldCheck, title: "Financial Health Score", body: "A clear 0–100 score with weekly improvement tips." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Nav */}
      <header className="max-w-7xl mx-auto px-6 lg:px-10 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 grid place-items-center text-white font-display font-semibold">M</div>
          <span className="font-display font-semibold tracking-tight text-lg">MoneyMind</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login"><Button data-testid="landing-login-btn" variant="ghost" className="rounded-full">Sign in</Button></Link>
          <Link to="/register"><Button data-testid="landing-signup-btn" className="rounded-full bg-blue-600 hover:bg-blue-700">Get started</Button></Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-12 md:pt-24 pb-16 grid md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-7">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" /> AI Financial Coach for India
          </div>
          <h1 className="font-display font-light tracking-tight text-5xl sm:text-6xl lg:text-7xl leading-[1.02] text-slate-900">
            Spend smarter.<br/>
            <span className="text-blue-600">Save more.</span><br/>
            Worry less.
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed">
            MoneyMind turns your bank statements, UPI history, and credit card spend into clear insights, a personalized budget,
            and a financial coach that actually understands the Indian rupee.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register">
              <Button data-testid="hero-cta-btn" size="lg" className="rounded-full bg-blue-600 hover:bg-blue-700 px-7 h-12 text-base">
                Start free — no card needed <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg" className="rounded-full h-12 px-7 text-base border-slate-200">See live demo</Button>
            </Link>
          </div>
          <div className="mt-10 flex items-center gap-6 text-sm text-slate-500">
            <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600"/> Bank-grade encryption</div>
            <div className="flex items-center gap-2"><BarChart3 className="w-4 h-4 text-blue-600"/> Built for ₹ INR</div>
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="relative">
            <div className="absolute -inset-6 bg-gradient-to-br from-blue-200/40 via-transparent to-emerald-200/40 rounded-[3rem] blur-2xl"></div>
            <div className="relative bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 p-7">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Total Balance</div>
              <div className="font-numeric text-5xl font-light text-slate-900 mt-2">₹1,82,450</div>
              <div className="mt-1 inline-flex items-center gap-1 text-sm text-emerald-600 font-medium">
                <TrendingUp className="w-4 h-4" /> +12.4% this month
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-2xl p-4">
                  <div className="text-xs text-slate-500">Spent</div>
                  <div className="font-numeric text-xl font-medium text-slate-900 mt-1">₹42,310</div>
                </div>
                <div className="bg-emerald-50 rounded-2xl p-4">
                  <div className="text-xs text-emerald-700">Saved</div>
                  <div className="font-numeric text-xl font-medium text-emerald-700 mt-1">₹37,690</div>
                </div>
              </div>

              <div className="mt-5 p-4 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white">
                <div className="flex items-center gap-2 text-blue-700 text-xs font-semibold tracking-wide uppercase mb-2">
                  <Sparkles className="w-3.5 h-3.5" /> AI Insight
                </div>
                <div className="text-sm text-slate-700 leading-relaxed">
                  You spent ₹9,400 on food delivery this month — that's 27% above your average. Switching to home meals 2× a week could save ₹2,500.
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>Financial Health Score</span><span className="font-medium text-slate-900">78 / 100</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500" style={{ width: "78%" }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20">
        <div className="max-w-2xl">
          <div className="text-xs uppercase tracking-wider text-blue-600 font-semibold">Everything you need</div>
          <h2 className="font-display font-light text-4xl sm:text-5xl tracking-tight mt-3 text-slate-900">A real coach, not just a tracker.</h2>
          <p className="text-slate-600 mt-4 text-lg leading-relaxed">
            Most apps show you charts. MoneyMind explains them, suggests what to do next, and helps you stick to it.
          </p>
        </div>

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div key={f.title} className="bg-white border border-slate-100 rounded-3xl p-7 hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 grid place-items-center text-blue-600 mb-5">
                <f.icon className="w-5 h-5" />
              </div>
              <div className="font-display font-medium text-lg text-slate-900">{f.title}</div>
              <div className="text-sm text-slate-600 mt-2 leading-relaxed">{f.body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-6 lg:px-10 py-20">
        <div className="rounded-3xl bg-slate-900 text-white p-10 sm:p-14 relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl"></div>
          <div className="relative">
            <h3 className="font-display font-light text-3xl sm:text-4xl tracking-tight">Your money. Finally, clearly.</h3>
            <p className="text-slate-300 mt-3 max-w-lg">Sign up in seconds. Import a CSV or add a few transactions. Watch your AI coach do the rest.</p>
            <Link to="/register">
              <Button data-testid="footer-cta-btn" size="lg" className="rounded-full bg-white text-slate-900 hover:bg-slate-100 mt-8 px-7 h-12 text-base">
                Create my account <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="max-w-7xl mx-auto px-6 lg:px-10 py-10 text-sm text-slate-500 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>© {new Date().getFullYear()} MoneyMind AI · Educational use only, not professional financial advice.</div>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-slate-900">Sign in</Link>
            <Link to="/register" className="hover:text-slate-900">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
