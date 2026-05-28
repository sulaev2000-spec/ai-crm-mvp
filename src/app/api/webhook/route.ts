import { NextRequest, NextResponse } from 'next/server';
import { getDialogState, messages } from '@/lib/messages';
import OpenAI from 'openai';

const VERIFY_TOKEN = 'verify_token_123';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function sendFacebookMessage(senderId: string, text: string) {
  const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;

  if (!token) {
    console.error('FACEBOOK_PAGE_ACCESS_TOKEN is missing');
    return;
  }

  const response = await fetch(
    `https://graph.facebook.com/v19.0/me/messages?access_token=${token}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: { id: senderId },
        messaging_type: 'RESPONSE',
        message: { text },
      }),
    }
  );

  if (!response.ok) {
    console.error('Facebook Send API error:', await response.text());
  }
}

async function generateAiReply(userText: string) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
          'Ты AI-ассистент в CRM. Отвечай кратко, понятно и по делу на русском языке.',
      },
      {
        role: 'user',
        content: userText,
      },
    ],
  });

  return completion.choices[0]?.message?.content || 'Извините, не смог ответить.';
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;

  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse('Verification failed', { status: 403 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  console.log('Webhook event:', JSON.stringify(body, null, 2));

  if (body.object === 'page') {
    for (const entry of body.entry || []) {
      for (const event of entry.messaging || []) {
        const senderId = event.sender?.id;
        const text = event.message?.text;

        if (senderId && text) {
          const state = getDialogState(senderId);

          messages.push({
            id: crypto.randomUUID(),
            channel: 'facebook',
            senderId,
            text,
            timestamp: Date.now(),
            direction: 'incoming',
            senderType: 'client',
          });

          if (!state.aiEnabled) {
            state.status = 'Передан оператору';
            console.log('AI is disabled for dialog:', senderId);
            continue;
          }

          state.status = 'Отвечает ИИ';

          const aiReply = await generateAiReply(text);

          await sendFacebookMessage(senderId, aiReply);

          messages.push({
            id: crypto.randomUUID(),
            channel: 'facebook',
            senderId,
            text: aiReply,
            timestamp: Date.now(),
            direction: 'outgoing',
            senderType: 'ai',
          });

          console.log('Saved incoming message:', text);
          console.log('Sent AI reply:', aiReply);
        }
      }
    }
  }

  return NextResponse.json({ success: true });
}