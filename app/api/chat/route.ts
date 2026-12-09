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
      return NextResponse.json(
        { error: "EMP AI's interface is online, but live AI is not connected yet. Add GEMINI_API_KEY in Vercel → Project Settings → Environment Variables, then redeploy." },
        { status: 503 }
      );
    }

    const modelName = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
    const ai = new GoogleGenerativeAI(apiKey);
    const model = ai.getGenerativeModel({
      model: modelName,
      systemInstruction: "You are EMP AI, a thoughtful, clear, helpful AI assistant. Be accurate, explain uncertainty, and respond in the user's language."
    });

    const result = await model.generateContent(message);
    return NextResponse.json({ text: result.response.text(), model: modelName });
  } catch (error) {
    console.error("EMP AI chat error:", error);
    return NextResponse.json({ error: "The AI request could not be completed. Please try again." }, { status: 500 });
  }
}
