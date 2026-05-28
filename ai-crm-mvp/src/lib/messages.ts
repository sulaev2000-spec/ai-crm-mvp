export type Message = {
  id: string;
  channel: 'facebook';
  senderId: string;
  text: string;
  timestamp: number;
  direction: 'incoming' | 'outgoing';
};

export const messages: Message[] = [];