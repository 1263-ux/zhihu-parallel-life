import React, { useEffect, useRef, useState } from "react";
import { chatWithParallelSelfApi } from "../../lib/api";
import {
  resolveDeskTheaterImage,
  type ProtagonistGender,
} from "../../lib/artRegistry";
import { playKanshanPopSound } from "../../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../../lib/v5Enricher";
import type { ChoiceRecord, Stance, TopicPack, VerifiedEvent } from "../../types/domain";
import { KanshanPortrait } from "../KanshanPortrait";
import type { PersonalityProfile } from "./personalityEngine";

interface ChatTurn {
  id: string;
  role: "user" | "parallel-self";
  text: string;
  timestamp: string;
  citedEvents?: VerifiedEvent[];
}

interface ParallelSelfChatModalProps {
  pack: TopicPack;
  gender: ProtagonistGender;
  userOpeningLine: string;
  chosenStance: Stance;
  profile: PersonalityProfile;
  history?: ChoiceRecord[];
  onClose: () => void;
}

const QUICK_QUESTIONS = [
  "说实话，选了另一条路的你，这三年后悔过吗？",
  "现在每个月的收入、存款和真实状态怎么样？",
  "最崩溃的那天晚上，你是怎么扛过来的？",
  "如果能回到今天，你会劝我勇敢冲，还是劝我留下来？",
];

function scoreEventRelevance(ev: VerifiedEvent, question: string): number {
  const tokens = question
    .replace(/[？?！!，,。.\s]/g, " ")
    .split(" ")
    .filter((w) => w.length >= 2);
  let score = ev.votes <= 25 ? 2 : 1;
  const hay = `${ev.title} ${ev.quote} ${ev.stage}`;
  for (const t of tokens) {
    if (hay.includes(t)) score += 6;
  }
  if (/后悔|崩溃|压力|难|熬/.test(question) && ev.sentiment === "negative") score += 4;
  if (/值得|收获|自由|开心/.test(question) && ev.sentiment === "positive") score += 4;
  if (/钱|薪|收入|房|存款|账/.test(question) && /[钱薪万房租存款补助]/.test(hay)) score += 5;
  return score;
}

export const ParallelSelfChatModal: React.FC<ParallelSelfChatModalProps> = ({
  pack,
  gender,
  userOpeningLine,
  chosenStance,
  profile,
  history = [],
  onClose,
}) => {
  const oppositeStance: Stance = chosenStance === "stay" ? "go" : "stay";
  const pronoun = gender === "he" ? "他" : "她";
  const oppositeLabel =
    oppositeStance === "go" ? `当年转身出发的${pronoun}` : `当年选择留守的${pronoun}`;
  const selfRoleTag = gender === "he" ? "男主平行线 · 另一个他" : "女主平行线 · 另一个她";

  const [turns, setTurns] = useState<ChatTurn[]>(() => {
    const openerEv =
      pack.events.find((e) => e.stance === oppositeStance && e.votes <= 25) ||
      pack.events.find((e) => e.stance === oppositeStance) ||
      pack.events[0];
    return [
      {
        id: "init-1",
        role: "parallel-self",
        timestamp: "3 年后 · 23:42",
        text: `信号接通了。这里是 3 年后、在《${pack.topic.title}》岔路口选了另一边的「${selfRoleTag}」。看你带着「${profile.archetype.name}」的底色，真像当年的自己——关于“${userOpeningLine.slice(0, 26)}${userOpeningLine.length > 26 ? "…" : ""}”，你想先问哪一件实话？`,
        citedEvents: openerEv ? [openerEv] : [],
      },
    ];
  });

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [turns, sending]);

  const handleSend = async (textOverride?: string) => {
    const q = (textOverride ?? draft).trim();
    if (!q || sending) return;
    setDraft("");
    playKanshanPopSound();

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: "user",
      timestamp: "此刻",
      text: q,
    };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setSending(true);

    try {
      const seenEventIds = Array.from(
        new Set(
          turns.flatMap((t) => (t.citedEvents || []).map((ev) => ev.eventId)),
        ),
      );
      const choicesSummary = history
        .map((h) => `${h.stage}：${h.label}`)
        .join("；");

      const res = await chatWithParallelSelfApi({
        topicId: pack.topic.id,
        gender,
        archetypeName: profile.archetype.name,
        userOpeningLine: choicesSummary
          ? `${userOpeningLine}（已走轨迹：${choicesSummary}）`
          : userOpeningLine,
        chosenStance,
        message: q,
        messages: nextTurns.map((t) => ({
          role: t.role === "user" ? "user" : "assistant",
          content: t.text,
          citedEventIds: (t.citedEvents || []).map((ev) => ev.eventId),
        })),
        history: nextTurns.map((t) => ({
          role: t.role,
          text: t.text,
          citedEventIds: (t.citedEvents || []).map((ev) => ev.eventId),
        })),
      });

      const unseenLocal = [...pack.events]
        .filter((e) => (e.stance === oppositeStance || e.stance === "mixed") && !seenEventIds.includes(e.eventId))
        .sort((a, b) => scoreEventRelevance(b, q) - scoreEventRelevance(a, q))
        .slice(0, 2);

      const fallbackLocal = unseenLocal.length > 0
        ? unseenLocal
        : [...pack.events]
            .filter((e) => e.stance === oppositeStance || e.stance === "mixed")
            .sort((a, b) => scoreEventRelevance(b, q) - scoreEventRelevance(a, q))
            .slice(0, 2);

      const cited =
        res?.citations && res.citations.length > 0
          ? res.citations.slice(0, 2)
          : fallbackLocal;

      const replyText =
        res?.reply ||
        `站在 3 年后回头看，以咱们「${profile.archetype.name}」的性格，选${oppositeStance === "go" ? "出发" : "留守"}这条路既没有别人吹的那么完美，也没深夜想象的那么糟。${
          cited[0]
            ? `我翻出同路人的一句实话压在下面（${cited[0].votes}赞 · ${cited[0].stage}）：“${cited[0].quote.slice(0, 58)}${cited[0].quote.length > 58 ? "…" : ""}”——点击原答就能看到完整账本。`
            : "每条路前两年都要付一笔现实学费，记得提前留足退路。"
        }`;

      setTurns((prev) => [
        ...prev,
        {
          id: `p-${Date.now()}`,
          role: "parallel-self",
          timestamp: res?.mode === "llm" ? "3 年后 · 实时信号" : "3 年后 · 刚刚",
          text: replyText,
          citedEvents: cited,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="studio-modal-backdrop"
      style={{ background: "rgba(8, 9, 12, 0.82)", backdropFilter: "blur(12px)", padding: 14 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ink-bloom-enter"
        data-testid="parallel-self-chat-modal"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 920,
          height: "min(88vh, 740px)",
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid rgba(232, 190, 104, 0.36)",
          boxShadow: "0 32px 90px rgba(0, 0, 0, 0.72)",
          display: "flex",
          flexDirection: "column",
          background: "#111318",
          color: "#F3ECE0",
        }}
      >
        {/* Direction C Painterly Midnight Desk Theater Backdrop */}
        <img
          src={`./${resolveDeskTheaterImage("chat")}`}
          alt="深夜书桌通讯"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.42,
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(14,16,22,0.82) 0%, rgba(14,16,22,0.58) 45%, rgba(14,16,22,0.92) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Header */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            padding: "16px 22px",
            borderBottom: "1px solid rgba(232, 190, 104, 0.22)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <KanshanPortrait mood="soften" size={44} />
            <div>
              <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                PARALLEL TRANSMISSION · 跨时空书桌连线中
              </div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 17, fontWeight: 700, marginTop: 2 }}>
                3 年后的另一个{pronoun} · {oppositeLabel}
              </div>
            </div>
          </div>

          <button type="button" onClick={onClose} className="cinema-ghost-link">
            挂断连线 ✕
          </button>
        </div>

        {/* Message Stream */}
        <div
          ref={scrollRef}
          style={{
            position: "relative",
            zIndex: 2,
            flex: 1,
            overflowY: "auto",
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {turns.map((turn) => {
            const isUser = turn.role === "user";
            return (
              <div
                key={turn.id}
                style={{
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  maxWidth: "82%",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    color: isUser ? "#A8B8C8" : "#E8BE68",
                    textAlign: isUser ? "right" : "left",
                  }}
                >
                  {isUser ? "此刻站在岔路口的你" : `3 年后的平行自己 · ${turn.timestamp}`}
                </div>

                <div
                  style={{
                    padding: "13px 17px",
                    borderRadius: isUser ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                    background: isUser
                      ? "rgba(110, 148, 178, 0.24)"
                      : "rgba(22, 20, 18, 0.78)",
                    backdropFilter: "blur(14px)",
                    border: isUser
                      ? "1px solid rgba(145, 186, 218, 0.4)"
                      : "1px solid rgba(232, 190, 104, 0.3)",
                    fontFamily: "var(--font-serif)",
                    fontSize: 14.5,
                    lineHeight: 1.72,
                    color: "#F6EFE4",
                  }}
                >
                  {turn.text}
                </div>

                {turn.citedEvents && turn.citedEvents.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {turn.citedEvents.map((ev) => (
                      <a
                        key={ev.eventId}
                        href={ev.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          textDecoration: "none",
                          padding: "9px 13px",
                          borderRadius: 10,
                          background: "rgba(255, 250, 240, 0.06)",
                          border: "1px solid rgba(232, 190, 104, 0.22)",
                          color: "#DCD0BE",
                          fontSize: 12,
                          lineHeight: 1.55,
                        }}
                      >
                        <div style={{ color: "#E8BE68", fontSize: 11, marginBottom: 3 }}>
                          知乎实证锚点 · {ensureEventAuthorDisplay(ev)} · {ev.votes} 赞 · 原答 ↗
                        </div>
                        “{ev.quote}”
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div style={{ fontSize: 12.5, color: "#E8BE68", fontFamily: "var(--font-serif)" }}>
              3 年后的你正在雨窗边回信…
            </div>
          )}
        </div>

        {/* Quick Prompts + Input Footer */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            padding: "12px 22px 18px",
            borderTop: "1px solid rgba(232, 190, 104, 0.2)",
            background: "rgba(12, 13, 17, 0.84)",
          }}
        >
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 10 }}>
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void handleSend(q)}
                className="cinema-ghost-link"
                style={{ fontSize: 11.5, padding: "5px 11px" }}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            style={{ display: "flex", gap: 10, alignItems: "center" }}
          >
            <input
              type="text"
              data-testid="parallel-chat-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="向 3 年后选了另一条路的自己发一句追问…"
              disabled={sending}
              className="cinema-line-input"
              style={{ flex: 1 }}
            />
            <button
              type="submit"
              data-testid="parallel-chat-send"
              disabled={sending || !draft.trim()}
              className="cinema-gold-cta"
              style={{ padding: "9px 20px", fontSize: 13 }}
            >
              发送 →
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
