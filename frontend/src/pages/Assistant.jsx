import React, { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Send, Trash2 } from "lucide-react";

const SUGGESTIONS = [
  "Where did I spend most last month?",
  "Can I afford a ₹40,000 phone?",
  "How much should I save monthly?",
  "What expenses can I reduce?",
];

export default function Assistant() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef();

  const load = async () => { const { data } = await api.get("/chat/history"); setMsgs(data); };
  useEffect(() => { load(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", content: msg }]);
    setBusy(true);
    try {
      const { data } = await api.post("/chat/send", { content: msg });
      setMsgs((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", content: "Sorry, I couldn't respond. Try again." }]);
    }
    setBusy(false);
  };

  const clear = async () => { await api.delete("/chat/history"); setMsgs([]); };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-6rem)]" data-testid="assistant-root">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-wider text-blue-600 font-semibold flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> Claude Sonnet 4.5</div>
          <h1 className="font-display font-light text-4xl tracking-tight mt-2 text-slate-900">AI Assistant</h1>
        </div>
        {msgs.length > 0 && <Button data-testid="btn-clear-chat" variant="outline" className="rounded-full" onClick={clear}><Trash2 className="w-4 h-4 mr-2" /> Clear</Button>}
      </div>

      <div className="flex-1 overflow-y-auto pr-2 space-y-4" data-testid="chat-messages">
        {msgs.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-3xl bg-blue-50 grid place-items-center text-blue-600 mb-4">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="font-display text-2xl text-slate-900">Ask me anything about your money</div>
            <div className="text-sm text-slate-500 mt-2 max-w-md mx-auto">I have full context of your spending, budgets, and goals — give me a try.</div>
            <div className="mt-6 flex flex-wrap gap-2 justify-center max-w-xl mx-auto">
              {SUGGESTIONS.map((s, i) => (
                <button key={i} data-testid={`suggestion-${i}`} onClick={() => send(s)} className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-sm text-slate-700 transition">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] px-5 py-3 rounded-3xl text-sm leading-relaxed ${
              m.role === "user"
                ? "bg-slate-900 text-white rounded-br-md"
                : "bg-blue-50 text-slate-900 rounded-bl-md"
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="flex justify-start"><div className="bg-blue-50 px-5 py-3 rounded-3xl text-sm text-blue-700">Thinking...</div></div>}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mt-4 flex gap-2 items-center bg-white border border-slate-200 rounded-full p-2 pl-5 shadow-sm">
        <Input data-testid="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your finances..." className="border-0 focus-visible:ring-0 bg-transparent" />
        <Button data-testid="chat-send" type="submit" disabled={busy || !input.trim()} className="rounded-full bg-blue-600 hover:bg-blue-700 h-10 w-10 p-0"><Send className="w-4 h-4" /></Button>
      </form>
    </div>
  );
}
