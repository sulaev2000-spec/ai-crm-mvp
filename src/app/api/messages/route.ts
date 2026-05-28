import { NextResponse } from 'next/server';
import { dialogStates, messages } from '@/lib/messages';

export async function GET() {
  return NextResponse.json({
    messages,
    dialogStates,
  });
}