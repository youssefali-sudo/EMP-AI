import OpenAI from "openai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "EMP AI's interface is online, but OpenAI is not connected yet. Add OPENAI_API_KEY in Vercel → Project Settings → Environment Variables, then redeploy." },
        { status: 503 }
      );
    }

    const client = new OpenAI({ apiKey });
    const model = process.env.OPENAI_MODEL || "gpt-5-mini";
    const response = await client.responses.create({
      model,
      instructions: "You are EMP AI, a thoughtful, clear, helpful AI assistant. Be accurate, explain uncertainty, and respond in the user's language.",
      input: message
    });

    return NextResponse.json({ text: response.output_text, model });
  } catch (error) {
    console.error("EMP AI OpenAI error:", error);
    return NextResponse.json(
      { error: "The AI request could not be completed. Check the API configuration and try again." },
      { status: 500 }
    );
  }
}
