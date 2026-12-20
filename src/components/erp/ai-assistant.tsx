import { useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDemo } from "@/lib/erp/store";
import { money } from "@/lib/erp/calculations";
import { Notice } from "./shared";

type Message = { question: string; answer: string };
const suggestions = ["Current stock", "Low-stock products", "Reserved export stock", "දැනුම්දීම්"];

export function GamageAI({ fullPage = false }: { fullPage?: boolean }) {
  const { data } = useDemo();
  const [open, setOpen] = useState(fullPage);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  function ask(value: string) {
    const normalized = value.toLowerCase();
    const products = data.records["products"] ?? [];
    const raw = data.records["raw-materials"] ?? [];
    const low = products.filter((product) => product.quantity < product.minimum);
    let answer =
      "Ask about current pepper, rice, available or low-stock inventory. Responses are simulated from this browser's demo records.";
    if (normalized.includes("low") || normalized.includes("අඩු"))
      answer = low.length
        ? `${low.length} finished products are below threshold: ${low.map((item) => `${item.name} (${money(item.quantity)} available)`).join(", ")}.`
        : "No finished products are below their configured thresholds.";
    else if (normalized.includes("reserved") || normalized.includes("export"))
      answer =
        "Reserved export stock is 0 KG in this Phase 1 demo. Export reservation is a Phase 2 preview and has not changed physical stock.";
    else if (normalized.includes("pepper") || normalized.includes("ගම්මිරිස්"))
      answer = `Pepper batch records contain ${money(raw.filter((item) => item.category === "Pepper" || item.category === "Spices").reduce((sum, item) => sum + item.quantity, 0))} KG of physical demo stock. Payable purchase weight is tracked separately.`;
    else if (
      normalized.includes("rice") ||
      normalized.includes("paddy") ||
      normalized.includes("සහල්")
    )
      answer = `Paddy and rice demo records contain ${money(raw.filter((item) => item.category === "Paddy" || item.category === "Rice").reduce((sum, item) => sum + item.quantity, 0))} KG of raw physical stock and ${money(products.filter((item) => item.category === "Rice").reduce((sum, item) => sum + item.quantity, 0))} finished product units.`;
    else if (
      normalized.includes("stock") ||
      normalized.includes("තොග") ||
      normalized.includes("දැනුම්දීම්")
    )
      answer = `The demo has ${products.length} finished products and ${raw.length} raw-material batch records. ${low.length} finished products need attention. Available stock equals physical stock because export reservations are not yet operational.`;
    setMessages((current) => [...current, { question: value, answer }]);
    setQuestion("");
  }

  const panel = (
    <>
      <Notice warning>
        Simulated read-only responses from local demo data. No external AI API is connected.
      </Notice>
      <div className="ai-messages" aria-live="polite">
        {!messages.length && (
          <div className="ai-empty">
            <Sparkles />
            <p>Ask a question about your current demo inventory.</p>
          </div>
        )}
        {messages.map((message, index) => (
          <div key={index} className="ai-exchange">
            <p className="ai-question">{message.question}</p>
            <p className="ai-answer">{message.answer}</p>
          </div>
        ))}
      </div>
      <div className="ai-suggestions">
        {suggestions.map((suggestion) => (
          <Button key={suggestion} variant="outline" size="sm" onClick={() => ask(suggestion)}>
            {suggestion}
          </Button>
        ))}
      </div>
      <form
        className="ai-input"
        onSubmit={(event) => {
          event.preventDefault();
          if (question.trim()) ask(question.trim());
        }}
      >
        <input
          aria-label="Ask Gamage AI"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about demo stock…"
        />
        <Button type="submit" size="icon" aria-label="Send question">
          <Send />
        </Button>
      </form>
    </>
  );

  if (fullPage) return <section className="panel ai-page">{panel}</section>;
  return (
    <>
      <Button className="ai-fab" onClick={() => setOpen(true)} aria-label="Open Gamage AI">
        <Bot />
        <span>Gamage AI</span>
        <small>Preview</small>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="ai-dialog">
          <DialogTitle className="flex items-center gap-2">
            <Bot /> Gamage AI <span className="badge warning">Simulated</span>
          </DialogTitle>
          <DialogDescription>
            Read-only English and Sinhala inventory assistant preview.
          </DialogDescription>
          {panel}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AIFloatingButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="ai-fab" onClick={() => setOpen(true)} aria-label="Open Gamage AI">
        <Bot />
        <span>Gamage AI</span>
        <small>Preview</small>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="ai-dialog">
          <DialogTitle className="flex items-center gap-2">
            <Bot /> Gamage AI <span className="badge warning">Simulated</span>
          </DialogTitle>
          <DialogDescription>
            Read-only inventory answers. No external AI is connected.
          </DialogDescription>
          <GamageAI fullPage />
          <Button
            variant="ghost"
            size="icon"
            className="ai-close"
            onClick={() => setOpen(false)}
            aria-label="Close assistant"
          >
            <X />
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
