import React, { useEffect, useRef, useState } from "react";
import { chatWithParallelSelfApi } from "../../lib/api";
import {
  resolveDeskTheaterImage,
  type ProtagonistGender,
} from "../../lib/artRegistry";
import { playKanshanPopSound } from "../../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../../lib/v5Enricher";
import { useIsMobile } from "../../lib/useIsMobile";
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
  const isMobile = useIsMobile(640);

  const [expandedEvidenceIds, setExpandedEvidenceIds] = useState<Record<string, boolean>>({});
  const [turns, setTurns] = useState<ChatTurn[]>(() => [
    {
      id: "init-1",
      role: "parallel-self",
      timestamp: "3 年后 · 23:42",
      text: `喂，接通了吗？这边刚下完一场雨，书桌上还亮着一盏小台灯。我是三年后在《${pack.topic.title}》那个夜晚选了另一条路的你——其实我记得你今晚反复念叨的那句“${userOpeningLine.slice(0, 28)}${userOpeningLine.length > 28 ? "…" : ""}”，也懂咱们「${profile.archetype.name}」的性子：嘴上说在算账，心里其实是在怕后悔。趁这会儿没人打扰，你想先问我什么？`,
    },
  ]);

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

      const res = await chatWithParallelSelfApi({
        topicId: pack.topic.id,
        gender,
        archetypeName: profile.archetype.name,
        userOpeningLine,
        choicesMade: history.map((h) => ({
          stage: h.stage,
          label: h.label,
          stance: h.stance,
        })),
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
        `站在三年后回头看，以咱们「${profile.archetype.name}」的脾气，选${oppositeStance === "go" ? "出发" : "留守"}这条路既没有别人吹得那么完美，也没深夜躺在床上想的那么可怕。真走下来才知道，前两年确实要交一笔现实学费，但只要提前留足底牌，人比自己想象的抗造得多。你现在最担心的，到底是哪一块？`;

      setTurns((prev) => [
        ...prev,
        {
          id: `p-${Date.now()}`,
          role: "parallel-self",
          timestamp: res?.mode === "llm" ? "3 年后 · 深夜连线" : "3 年后 · 刚刚",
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
      style={{
        background: "rgba(8, 9, 12, 0.82)",
        backdropFilter: "blur(12px)",
        padding: isMobile ? 8 : 14,
      }}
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
          height: isMobile ? "min(93dvh, 760px)" : "min(88vh, 740px)",
          borderRadius: isMobile ? 16 : 18,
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
            padding: isMobile ? "12px 14px" : "16px 22px",
            borderBottom: "1px solid rgba(232, 190, 104, 0.22)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 9 : 12, minWidth: 0 }}>
            <KanshanPortrait mood="soften" size={isMobile ? 36 : 44} />
            <div style={{ minWidth: 0 }}>
              <div className="cinema-kicker" style={{ color: "#E8BE68", fontSize: isMobile ? 10 : 11 }}>
                {isMobile ? "深夜跨时空连线中" : "PARALLEL TRANSMISSION · 跨时空书桌连线中"}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: isMobile ? 14.5 : 17,
                  fontWeight: 700,
                  marginTop: 2,
                }}
              >
                3 年后的另一个{pronoun} · {oppositeLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cinema-ghost-link"
            style={{
              flexShrink: 0,
              whiteSpace: "nowrap",
              padding: isMobile ? "5px 10px" : undefined,
              fontSize: isMobile ? 12 : undefined,
            }}
          >
            {isMobile ? "挂断 ✕" : "挂断连线 ✕"}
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
            padding: isMobile ? "14px 13px" : "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: isMobile ? 13 : 16,
          }}
        >
          {turns.map((turn) => {
            const isUser = turn.role === "user";
            return (
              <div
                key={turn.id}
                style={{
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  maxWidth: isMobile ? "90%" : "82%",
                  display: "flex",
                  flexDirection: "column",
                  gap: 7,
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
                    padding: isMobile ? "11px 13px" : "13px 17px",
                    borderRadius: isUser ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                    background: isUser
                      ? "rgba(110, 148, 178, 0.24)"
                      : "rgba(22, 20, 18, 0.78)",
                    backdropFilter: "blur(14px)",
                    border: isUser
                      ? "1px solid rgba(145, 186, 218, 0.4)"
                      : "1px solid rgba(232, 190, 104, 0.3)",
                    fontFamily: "var(--font-serif)",
                    fontSize: isMobile ? 14 : 14.5,
                    lineHeight: 1.68,
                    color: "#F6EFE4",
                    whiteSpace: "pre-line",
                  }}
                >
                  {turn.text}
                </div>

                {turn.citedEvents && turn.citedEvents.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedEvidenceIds((prev) => ({
                          ...prev,
                          [turn.id]: !prev[turn.id],
                        }))
                      }
                      style={{
                        alignSelf: "flex-start",
                        appearance: "none",
                        border: "1px solid rgba(232, 190, 104, 0.24)",
                        background: "rgba(255, 250, 240, 0.05)",
                        color: "#B9A993",
                        borderRadius: 999,
                        padding: "3px 11px",
                        fontSize: 11,
                        cursor: "pointer",
                        fontFamily: "var(--font-serif)",
                      }}
                    >
                      {expandedEvidenceIds[turn.id]
                        ? "收起现实同路人印证 ▴"
                        : `现实同路人印证（${turn.citedEvents.length} 条真实经历） ▾`}
                    </button>

                    {expandedEvidenceIds[turn.id] &&
                      turn.citedEvents.map((ev) => (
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
                            真实同路人 · {ensureEventAuthorDisplay(ev)} · {ev.votes} 赞 · 原答 ↗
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
            padding: isMobile
              ? "9px 12px calc(12px + env(safe-area-inset-bottom, 0px))"
              : "12px 22px 18px",
            borderTop: "1px solid rgba(232, 190, 104, 0.2)",
            background: "rgba(12, 13, 17, 0.88)",
          }}
        >
          <div
            className={isMobile ? "mobile-scroll-row" : undefined}
            style={{
              display: "flex",
              gap: 7,
              flexWrap: isMobile ? "nowrap" : "wrap",
              marginBottom: isMobile ? 8 : 10,
              paddingBottom: isMobile ? 2 : 0,
            }}
          >
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void handleSend(q)}
                className="cinema-ghost-link"
                style={{
                  fontSize: 11.5,
                  padding: "5px 11px",
                  flexShrink: 0,
                  whiteSpace: isMobile ? "nowrap" : undefined,
                }}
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
            style={{ display: "flex", gap: 8, alignItems: "center" }}
          >
            <input
              type="text"
              data-testid="parallel-chat-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="向 3 年后选了另一条路的自己发一句追问…"
              disabled={sending}
              className="cinema-line-input"
              style={{ flex: 1, minWidth: 0 }}
            />
            <button
              type="submit"
              data-testid="parallel-chat-send"
              disabled={sending || !draft.trim()}
              className="cinema-gold-cta"
              style={{
                padding: isMobile ? "9px 15px" : "9px 20px",
                fontSize: 13,
                width: "auto",
                flexShrink: 0,
                whiteSpace: "nowrap",
              }}
            >
              发送 →
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
