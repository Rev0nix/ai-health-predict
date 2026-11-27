import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { chatApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import DisclaimerBanner from "../components/common/DisclaimerBanner";
import LoadingSkeleton from "../components/common/LoadingSkeleton";
import { extractApiError, formatDateTime } from "../utils/formatters";

const SUGGESTED_PROMPTS = [
  "What are the early signs of diabetes?",
  "How can I improve my heart health?",
  "Explain my BMI.",
  "What is a balanced diet?",
  "How can I improve my sleep?",
];

export default function Assistant() {
  const { addToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [shareContext, setShareContext] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [copiedId, setCopiedId] = useState(null);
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
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const msg = (textToSend ?? input).trim();
    if (!msg || sending) return;

    setProviderError("");
    setSending(true);
    if (!textToSend) setInput("");

    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: msg,
      used_health_context: shareContext,
      is_emergency: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const { data } = await chatApi.send({
        message: msg,
        include_health_context: shareContext,
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserMsg.id),
        data.user_message,
        data.assistant_message,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
      if (!textToSend) setInput(msg);
      const errMsg = extractApiError(
        err,
        "Unable to connect to the AI Health Assistant service."
      );
      setProviderError(errMsg);
      addToast(errMsg, "error");
    } finally {
      setSending(false);
    }
  };

  const handleNewOrClearConversation = async (confirmText) => {
    if (messages.length === 0) return;
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      await chatApi.clear();
      setMessages([]);
      setProviderError("");
      addToast("Started a fresh conversation.", "success");
    } catch (err) {
      addToast(extractApiError(err, "Unable to reset conversation."), "error");
    }
  };

  const handleCopy = async (id, content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      addToast("Could not copy text to clipboard.", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            AI Health Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Conversational health education, nutrition, fitness, and medical
            report understanding.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              handleNewOrClearConversation(
                "Start a new conversation? This clears the current chat context."
              )
            }
            className="btn-secondary !py-2 !text-xs"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-teal-600" />
            New Conversation
          </button>
          <button
            type="button"
            onClick={() =>
              handleNewOrClearConversation("Clear your entire chat history?")
            }
            className="btn-secondary !py-2 !text-xs text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Chat
          </button>
        </div>
      </div>

      <DisclaimerBanner text="Medical Safety Notice: This AI Health Assistant provides educational health information only. It cannot diagnose conditions, prescribe medications, or modify prescribed treatments. For urgent or life-threatening symptoms, call local emergency services immediately." />

      <div className="medical-card flex flex-col h-[calc(100vh-260px)] min-h-[520px] max-h-[720px] overflow-hidden">
        {/* Context Permission Bar */}
        <div className="border-b border-slate-100 bg-ice-50/70 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs font-medium text-navy-800 cursor-pointer">
            <input
              type="checkbox"
              checked={shareContext}
              onChange={(e) => setShareContext(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            Include my latest saved health assessment metrics for context
          </label>
          <span className="text-[11px] font-semibold text-teal-700">
            {shareContext ? "Health Context Enabled" : "Standard Privacy Mode"}
          </span>
        </div>

        {/* Provider Connection Error Banner */}
        {providerError && (
          <div className="mx-4 mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p className="font-semibold">AI Connection Error</p>
              <p className="mt-0.5">{providerError}</p>
            </div>
          </div>
        )}

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {loading ? (
            <LoadingSkeleton lines={4} />
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center space-y-5 px-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-md">
                <Sparkles className="h-7 w-7" />
              </div>
              <div className="max-w-lg space-y-2">
                <h2 className="text-lg sm:text-xl font-bold text-navy-900">
                  Hello! I&apos;m your AI Health Assistant.
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                  Ask me anything about your health, nutrition, fitness,
                  wellness, or medical reports. I&apos;m here to help you
                  understand your health better.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
                {SUGGESTED_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-navy-800 hover:border-teal-300 hover:bg-ice-50 transition shadow-sm"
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
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                      m.is_emergency
                        ? "bg-rose-600 text-white"
                        : "bg-gradient-to-br from-teal-600 to-cyan-600 text-white"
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
                  className={`group relative max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-navy-900 text-white"
                      : m.is_emergency
                      ? "border border-rose-300 bg-rose-50 text-rose-900"
                      : "border border-slate-200 bg-ice-50/70 text-navy-900"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none text-navy-900 prose-headings:text-navy-900 prose-headings:font-bold prose-headings:mt-3 prose-headings:mb-1.5 prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-strong:text-navy-900">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap text-xs sm:text-sm">
                      {m.content}
                    </p>
                  )}

                  <div
                    className={`mt-2 flex items-center justify-between gap-3 text-[10px] ${
                      m.role === "user" ? "text-slate-300" : "text-slate-400"
                    }`}
                  >
                    <span>{formatDateTime(m.created_at)}</span>
                    {m.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.content)}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-white hover:text-teal-700 transition"
                        aria-label="Copy response"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {m.role === "user" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ice-200 text-navy-800">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex gap-3 justify-start">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-cyan-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-ice-50/70 px-4 py-3 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-teal-600 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-2 w-2 rounded-full bg-teal-600 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-2 w-2 rounded-full bg-teal-600 animate-bounce" />
                <span className="ml-2 text-xs font-medium text-slate-500">
                  Thinking...
                </span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-slate-100 bg-white p-3.5 flex items-center gap-2.5"
        >
          <div className="input-wrapper flex-1">
            <Bot className="input-icon" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask any health, nutrition, lab report, or wellness question..."
              disabled={sending}
              className="input-field input-field-icon"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="btn-primary !h-12 shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">
              {sending ? "Sending..." : "Send"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
