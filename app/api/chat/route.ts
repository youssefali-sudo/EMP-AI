import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { message } = await request.json();
    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "EMP AI is ready for its AI connection. Add GEMINI_API_KEY in your deployment environment to activate live responses." }, { status: 503 });
    }
    const ai = new GoogleGenerativeAI(apiKey);
    const model = ai.getGenerativeModel({ model: "gemini-2.0-flash", systemInstruction: "You are EMP AI, a thoughtful, clear, helpful multimodal AI assistant. Be accurate, explain uncertainty, and respond in the user's language." });
    const result = await model.generateContent(message);
    return NextResponse.json({ text: result.response.text() });
  } catch (error) {
    console.error("EMP AI chat error:", error);
    return NextResponse.json({ error: "The AI request could not be completed. Please try again." }, { status: 500 });
  }
}
