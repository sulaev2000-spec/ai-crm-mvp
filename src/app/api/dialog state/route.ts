import { NextRequest, NextResponse } from 'next/server';
import { getDialogState } from '@/lib/messages';

export async function POST(req: NextRequest) {
  const { senderId, aiEnabled, status } = await req.json();

  if (!senderId) {
    return NextResponse.json({ error: 'senderId is required' }, { status: 400 });
  }

  const state = getDialogState(senderId);

  if (typeof aiEnabled === 'boolean') {
    state.aiEnabled = aiEnabled;
  }

  if (status) {
    state.status = status;
  }

  return NextResponse.json(state);
}