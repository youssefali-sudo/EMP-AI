"use client";

import { useMemo, useState } from "react";

type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};
type Quiz = { title: string; questions: Question[] };

function readQuiz(content: string): { before: string; quiz: Quiz | null } {
  const match = content.match(/<EMP_QUIZ>([\\s\\S]*?)<\\/EMP_QUIZ>/i);
  if (!match) return { before: content, quiz: null };
  try {
    const value = JSON.parse(match[1]) as Partial<Quiz>;
    if (typeof value.title !== "string" || !Array.isArray(value.questions) || value.questions.length < 1 || value.questions.length > 10) {
      return { before: content, quiz: null };
    }
    const questions = value.questions.filter((q): q is Question =>
      !!q && typeof q.question === "string" && Array.isArray(q.options) &&
      q.options.length === 4 && q.options.every((option) => typeof option === "string") &&
      Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3 &&
      typeof q.explanation === "string"
    );
    if (questions.length !== value.questions.length || !questions.length) return { before: content, quiz: null };
    return { before: content.replace(match[0], "").trim(), quiz: { title: value.title, questions } };
  } catch {
    return { before: content, quiz: null };
  }
}

export default function InteractiveQuiz({ content }: { content: string }) {
  const parsed = useMemo(() => readQuiz(content), [content]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  if (!parsed.quiz) return <>{content}</>;
  const quiz = parsed.quiz;
  const score = quiz.questions.reduce((sum, question, index) => sum + (answers[index] === question.correctIndex ? 1 : 0), 0);
  return (
    <div className="emp-interactive-quiz" dir="auto">
      {parsed.before && <div className="emp-quiz-intro">{parsed.before}</div>}
      <section style={{ marginTop: 14, padding: 16, border: "1px solid var(--border, #dbe2ea)", borderRadius: 16, background: "var(--card, #fff)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <strong>{quiz.title}</strong>
          <span style={{ fontSize: 12, opacity: .7 }}>{Object.keys(answers).length}/{quiz.questions.length} answered</span>
        </div>
        {quiz.questions.map((question, index) => (
          <fieldset key={index} style={{ border: 0, borderTop: "1px solid var(--border, #dbe2ea)", padding: "14px 0 4px", margin: 0 }}>
            <legend style={{ fontWeight: 650, padding: "8px 0", lineHeight: 1.6 }}>{index + 1}. {question.question}</legend>
            <div style={{ display: "grid", gap: 8 }}>
              {question.options.map((option, optionIndex) => {
                const chosen = answers[index] === optionIndex;
                const correct = submitted && optionIndex === question.correctIndex;
                const wrong = submitted && chosen && !correct;
                return (
                  <button key={optionIndex} type="button" disabled={submitted}
                    onClick={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))}
                    aria-pressed={chosen}
                    style={{ textAlign: "start", padding: "11px 12px", borderRadius: 10, border: correct ? "2px solid #16a34a" : wrong ? "2px solid #dc2626" : chosen ? "2px solid #2563eb" : "1px solid var(--border, #dbe2ea)", background: correct ? "rgba(22,163,74,.09)" : wrong ? "rgba(220,38,38,.08)" : chosen ? "rgba(37,99,235,.08)" : "transparent", color: "inherit", cursor: submitted ? "default" : "pointer" }}>
                    <span style={{ display: "inline-block", minWidth: 24, fontWeight: 700 }}>{String.fromCharCode(65 + optionIndex)}.</span> {option}
                  </button>
                );
              })}
            </div>
            {submitted && <p style={{ margin: "10px 0 2px", lineHeight: 1.6, fontSize: 13 }}><strong>{answers[index] === question.correctIndex ? "صحيح ✓" : "الإجابة الصحيحة موضحة بالأخضر."}</strong> {question.explanation}</p>}
          </fieldset>
        ))}
        {!submitted ? (
          <button type="button" disabled={Object.keys(answers).length !== quiz.questions.length}
            onClick={() => setSubmitted(true)}
            style={{ marginTop: 14, padding: "11px 16px", borderRadius: 999, border: 0, background: "#2563eb", color: "white", fontWeight: 650, opacity: Object.keys(answers).length !== quiz.questions.length ? .5 : 1 }}>
            تصحيح الاختبار
          </button>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 14 }}>
            <strong>نتيجتك: {score} من {quiz.questions.length}</strong>
            <button type="button" onClick={() => { setAnswers({}); setSubmitted(false); }} style={{ padding: "10px 14px", borderRadius: 999, border: "1px solid var(--border, #dbe2ea)", background: "transparent", color: "inherit" }}>إعادة الاختبار</button>
          </div>
        )}
      </section>
    </div>
  );
}
