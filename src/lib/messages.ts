export type Message = {
  id: string;
  channel: 'facebook';
  senderId: string;
  text: string;
  timestamp: number;
  direction: 'incoming' | 'outgoing';
  senderType: 'client' | 'ai' | 'operator';
};

export type DialogState = {
  senderId: string;
  aiEnabled: boolean;
  status: 'Новый' | 'В работе' | 'Отвечает ИИ' | 'Передан оператору' | 'Закрыт';
};

export const messages: Message[] = [];

export const dialogStates: Record<string, DialogState> = {};

export function getDialogState(senderId: string): DialogState {
  if (!dialogStates[senderId]) {
    dialogStates[senderId] = {
      senderId,
      aiEnabled: true,
      status: 'Новый',
    };
  }

  return dialogStates[senderId];
}