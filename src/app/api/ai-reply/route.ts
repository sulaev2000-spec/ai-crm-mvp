import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are a helpful AI support assistant. Answer briefly and clearly. If the question is complex, suggest transferring the dialog to a human operator.',
        },
        ...messages.map((msg: { sender: string; text: string }) => ({
          role: msg.sender === 'client' ? 'user' : 'assistant',
          content: msg.text,
        })),
      ],
    });

    return NextResponse.json({
      reply: completion.choices[0].message.content,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: 'AI reply failed' },
      { status: 500 }
    );
  }
}