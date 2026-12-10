"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("EMP AI client boundary caught an error:", error);
  }, [error]);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f8fafc", color: "#0f172a", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "min(100%, 620px)", padding: 28, border: "1px solid #e2e8f0", borderRadius: 18, background: "#fff", boxShadow: "0 12px 36px rgba(15,23,42,.07)" }}>
        <div style={{ color: "#2563eb", fontWeight: 800, letterSpacing: 1 }}>EMP AI · ERROR REPORT</div>
        <h1 style={{ fontSize: 24, margin: "14px 0 8px" }}>حصل خطأ أثناء فتح المحادثة</h1>
        <p style={{ color: "#64748b", lineHeight: 1.8, marginBottom: 18 }}>التطبيق التقط الخطأ بدل ما يقفل الصفحة. ابعت نص رسالة الخطأ دي للدعم عشان نحدد سببه.</p>
        <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", background: "#f1f5f9", borderRadius: 10, padding: 14, fontSize: 12, lineHeight: 1.7 }}>{error?.message || "Unknown client error"}</pre>
        {error?.digest && <p style={{ color: "#94a3b8", fontSize: 11 }}>Error ID: {error.digest}</p>}
        <button onClick={() => reset()} style={{ marginTop: 12, border: 0, borderRadius: 9, padding: "11px 18px", background: "#2563eb", color: "#fff", fontWeight: 700, cursor: "pointer" }}>إعادة المحاولة</button>
      </section>
    </main>
  );
}
