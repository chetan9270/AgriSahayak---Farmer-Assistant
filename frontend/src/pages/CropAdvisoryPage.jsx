import { useEffect, useRef, useState } from "react";
import { Send, Mic, MicOff, FileText, Trash2, Bot, User, Info } from "lucide-react";
import { sendCropAdvisoryMessage } from "../api/aiApi";
import { getApiErrorMessage } from "../api/client";
import { useFarms } from "../context/FarmContext";
import { LANGUAGES } from "../constants/options";
import Alert from "../components/Alert";
import FarmSummaryBanner from "../components/FarmSummaryBanner";

const SpeechRecognitionAPI =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

const CropAdvisoryPage = () => {
  const { selectedFarm } = useFarms();

  // Chat history is intentionally kept in page state ONLY (never saved to DB or localStorage)
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [language, setLanguage] = useState("en");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState("");

  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    setVoiceNotice("");

    if (!SpeechRecognitionAPI) {
      setVoiceNotice("Voice input is not supported in this browser. Please type your question.");
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      const langMeta = LANGUAGES.find((item) => item.code === language) || LANGUAGES[0];
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = langMeta.speechCode;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === "not-allowed") {
          setVoiceNotice("Microphone permission was denied. Allow mic access or type your question.");
        } else {
          setVoiceNotice("Voice capture stopped. You can try again or type your question.");
        }
      };
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          setQuestion((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice("Unable to start voice input. Please type your question.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const trimmed = question.trim();
    if (trimmed.length < 3) {
      setError("Please enter a question (at least 3 characters).");
      return;
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      language,
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setSending(true);

    try {
      const res = await sendCropAdvisoryMessage({
        question: trimmed,
        language,
        farmId: selectedFarm?.id || null,
      });

      const payload = res.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          text: payload.answer,
          insufficientContext: Boolean(payload.insufficientContext),
          sources: payload.sources || [],
          usedFarm: payload.usedFarm || null,
          language: payload.language || language,
        },
      ]);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch crop advice right now."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">AI Crop Advisory</h1>
          <p className="mt-1 text-sm text-stone-600">
            Answers come only from indexed agricultural PDFs, with document and page references.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Response language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="input-field py-2 text-sm"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError("");
              }}
              className="btn-secondary shrink-0 px-3 py-2 text-xs"
              title="Clear current page messages"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      <FarmSummaryBanner />

      <Alert type="error" message={error} />
      <Alert type="info" message={voiceNotice} />

      {/* Chat Panel */}
      <div className="card flex min-h-[460px] flex-col p-0 sm:p-0">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-agri-600" />
            Messages stay on this page only and are not saved after you leave or refresh.
          </span>
          <span className="font-medium text-stone-600">
            {SpeechRecognitionAPI ? "Voice supported" : "Text mode"}
          </span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6" style={{ maxHeight: "52vh" }}>
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-100 text-agri-700">
                <Bot className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-bold text-stone-900">
                Ask about your crop, soil, or irrigation
              </h2>
              <p className="mt-1 max-w-md text-xs text-stone-600 sm:text-sm">
                Choose English, Hindi, or Marathi above. If your uploaded PDFs do not cover a question, AgriSahayak will clearly tell you instead of guessing.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {[
                  "What are the irrigation needs for my crop?",
                  "How can I improve soil fertility?",
                  "माझ्या पिकासाठी कोणती काळजी घ्यावी?",
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuestion(sample)}
                    className="rounded-full border border-agri-200 bg-agri-50 px-3 py-1.5 text-xs font-medium text-agri-800 hover:bg-agri-100"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-agri-100 text-agri-700">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                    msg.role === "user"
                      ? "bg-agri-600 text-white"
                      : msg.insufficientContext
                        ? "border border-amber-200 bg-amber-50 text-amber-950"
                        : "border border-stone-200 bg-stone-50 text-stone-800"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {msg.role === "assistant" && msg.insufficientContext && (
                    <p className="mt-2 text-xs font-semibold text-amber-800">
                      Insufficient information in indexed PDF documents.
                    </p>
                  )}

                  {msg.role === "assistant" && msg.sources?.length > 0 && (
                    <div className="mt-3 border-t border-stone-200/80 pt-2.5">
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                        Sources Referenced
                      </p>
                      <ul className="space-y-1.5">
                        {msg.sources.map((src, idx) => (
                          <li
                            key={`${msg.id}-src-${idx}`}
                            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-agri-800">
                              <span className="inline-flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {src.document}
                              </span>
                              <span className="text-[11px] font-medium text-stone-500">
                                Page {src.page}
                              </span>
                            </div>
                            {src.excerpt && (
                              <p className="mt-1 line-clamp-2 text-[11px] text-stone-600">
                                “{src.excerpt}”
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-stone-700">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-3 text-sm text-stone-500">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-agri-100 text-agri-700">
                <Bot className="h-4 w-4 animate-pulse" />
              </div>
              Searching indexed PDFs and preparing answer...
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-stone-200 bg-stone-50/70 p-3 sm:p-4"
        >
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={!SpeechRecognitionAPI || sending}
              title={
                SpeechRecognitionAPI
                  ? isListening
                    ? "Stop listening"
                    : "Speak your question"
                  : "Voice input not supported in this browser"
              }
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition ${
                isListening
                  ? "border-red-400 bg-red-500 text-white animate-pulse"
                  : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              }`}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>

            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={
                language === "hi"
                  ? "अपना कृषि प्रश्न लिखें या बोलें..."
                  : language === "mr"
                    ? "तुमचा शेतीविषयक प्रश्न लिहा किंवा बोला..."
                    : "Type or speak your farming question..."
              }
              disabled={sending}
              className="input-field max-h-28 resize-none"
            />

            <button
              type="submit"
              disabled={sending || question.trim().length < 3}
              className="btn-primary h-11 shrink-0 px-4"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Ask</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CropAdvisoryPage;
