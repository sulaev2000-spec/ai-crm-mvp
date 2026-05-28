import { NextResponse } from 'next/server';
import { messages } from '@/lib/messages';

export async function GET() {
  return NextResponse.json(messages);
}