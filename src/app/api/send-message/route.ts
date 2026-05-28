import { NextRequest, NextResponse } from 'next/server';
import { getDialogState, messages } from '@/lib/messages';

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

export async function POST(req: NextRequest) {
  const { senderId, text } = await req.json();

  if (!senderId || !text) {
    return NextResponse.json(
      { error: 'senderId and text are required' },
      { status: 400 }
    );
  }

  const state = getDialogState(senderId);

  state.aiEnabled = false;
  state.status = 'Передан оператору';

  await sendFacebookMessage(senderId, text);

  messages.push({
    id: crypto.randomUUID(),
    channel: 'facebook',
    senderId,
    text,
    timestamp: Date.now(),
    direction: 'outgoing',
    senderType: 'operator',
  });

  return NextResponse.json({ success: true });
}