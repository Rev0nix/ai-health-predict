import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bot, Send, Trash2, User } from "lucide-react";
import { chatApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import DisclaimerBanner from "../components/common/DisclaimerBanner";
import LoadingSkeleton from "../components/common/LoadingSkeleton";
import { extractApiError, formatDateTime } from "../utils/formatters";

const QUICK_PROMPTS = [
  "What nutrition habits support healthy blood sugar?",
  "How much weekly exercise is recommended for heart wellness?",
  "Tips to improve sleep quality and manage daily stress?",
  "Explain what BMI measures and its limitations.",
];

export default function Assistant() {
  const { addToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [shareContext, setShareContext] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    async function loadChat() {
      try {
        const { data } = await chatApi.history();
        setMessages(data);
      } catch (err) {
        addToast(extractApiError(err, "Failed to load chat history."), "error");
      } finally {
        setLoading(false);
      }
    }
    loadChat();
  }, [addToast]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (textToSend) => {
    const msg = (textToSend ?? input).trim();
    if (!msg) return;
    setSending(true);
    if (!textToSend) setInput("");
    try {
      const { data } = await chatApi.send({
        message: msg,
        include_health_context: shareContext,
      });
      setMessages((prev) => [
        ...prev,
        data.user_message,
        data.assistant_message,
      ]);
    } catch (err) {
      addToast(extractApiError(err, "Failed to send message."), "error");
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    if (!window.confirm("Clear your wellness chat history?")) return;
    try {
      await chatApi.clear();
      setMessages([]);
      addToast("Chat history cleared.", "success");
    } catch (err) {
      addToast(extractApiError(err), "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            AI Health Wellness Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            General preventive wellness, nutrition, and lifestyle guidance with
            emergency symptom safety detection.
          </p>
        </div>

        <button
          onClick={clearHistory}
          className="btn-secondary !py-2 !text-xs text-rose-700 hover:bg-rose-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Chat
        </button>
      </div>

      <DisclaimerBanner text="Safety Guardrail: This assistant does NOT diagnose diseases, prescribe medication, or alter prescribed treatments. For severe or life-threatening symptoms, call local emergency services immediately." />

      <div className="medical-card flex flex-col h-[560px] overflow-hidden">
        {/* Permission Toggle & Quick Prompts */}
        <div className="border-b border-slate-100 bg-ice-50/70 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-navy-800 cursor-pointer">
            <input
              type="checkbox"
              checked={shareContext}
              onChange={(e) => setShareContext(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            Share my latest saved health assessment metrics as context
          </label>
          <span className="text-[11px] font-semibold text-teal-700">
            Context: {shareContext ? "Enabled with permission" : "Private"}
          </span>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <LoadingSkeleton lines={4} />
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Bot className="h-6 w-6" />
              </div>
              <div className="max-w-md space-y-1">
                <p className="text-sm font-bold text-navy-900">
                  Ask a Preventive Wellness Question
                </p>
                <p className="text-xs text-slate-500">
                  Choose a starter topic below or type your own question.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-navy-800 hover:border-teal-300 hover:bg-ice-50 transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {m.role === "assistant" && (
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      m.is_emergency
                        ? "bg-rose-600 text-white"
                        : "bg-teal-600 text-white"
                    }`}
                  >
                    {m.is_emergency ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>
                )}

                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-navy-900 text-white"
                      : m.is_emergency
                      ? "border border-rose-300 bg-rose-50 text-rose-900"
                      : "border border-slate-200 bg-ice-50/70 text-navy-900"
                  }`}
                >
                  {m.content}
                  <div
                    className={`mt-1.5 text-[10px] ${
                      m.role === "user" ? "text-slate-300" : "text-slate-400"
                    }`}
                  >
                    {formatDateTime(m.created_at)}
                  </div>
                </div>

                {m.role === "user" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ice-200 text-navy-800">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-slate-100 bg-white p-3.5 flex gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about nutrition, exercise, blood pressure habits, sleep..."
            disabled={sending}
            className="input-field"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="btn-primary shrink-0"
          >
            <Send className="h-4 w-4" />
            {sending ? "..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
