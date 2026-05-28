'use client';

import { useEffect, useMemo, useState } from 'react';

type Channel = 'Facebook' | 'WhatsApp';
type Status = 'Новый' | 'В работе' | 'Отвечает ИИ' | 'Передан оператору' | 'Закрыт';

type Message = {
  sender: 'client' | 'ai' | 'operator';
  text: string;
};

type Dialog = {
  id: string;
  name: string;
  channel: Channel;
  status: Status;
  aiEnabled: boolean;
  messages: Message[];
};

export default function Home() {
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState<'All' | Channel>('All');
  const [message, setMessage] = useState('');

  async function loadMessages() {
    const res = await fetch('/api/messages');
    const data = await res.json();

    const groupedBySender: Record<string, Dialog> = {};

    data.messages.forEach((msg: any) => {
      const state = data.dialogStates[msg.senderId];

      if (!groupedBySender[msg.senderId]) {
        groupedBySender[msg.senderId] = {
          id: msg.senderId,
          name: msg.senderId,
          channel: 'Facebook',
          status: state?.status ?? 'Новый',
          aiEnabled: state?.aiEnabled ?? true,
          messages: [],
        };
      }

      groupedBySender[msg.senderId].messages.push({
        sender: msg.senderType ?? (msg.direction === 'incoming' ? 'client' : 'operator'),
        text: msg.text,
      });
    });

    const realDialogs = Object.values(groupedBySender);

    setDialogs(realDialogs);

    if (!selectedId && realDialogs.length > 0) {
      setSelectedId(realDialogs[0].id);
    }
  }

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 2000);
    return () => clearInterval(interval);
  }, [selectedId]);

  const selectedDialog =
    dialogs.find((dialog) => dialog.id === selectedId) ?? dialogs[0];

  const filteredDialogs = useMemo(() => {
    if (channelFilter === 'All') return dialogs;
    return dialogs.filter((dialog) => dialog.channel === channelFilter);
  }, [dialogs, channelFilter]);

  async function toggleAi() {
    if (!selectedDialog) return;

    await fetch('/api/dialog-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderId: selectedDialog.id,
        aiEnabled: !selectedDialog.aiEnabled,
        status: selectedDialog.aiEnabled ? 'Передан оператору' : 'Отвечает ИИ',
      }),
    });

    await loadMessages();
  }

  async function changeStatus(status: Status) {
    if (!selectedDialog) return;

    await fetch('/api/dialog-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderId: selectedDialog.id,
        status,
      }),
    });

    await loadMessages();
  }

  async function sendOperatorMessage() {
    if (!selectedDialog || !message.trim()) return;

    const text = message.trim();
    setMessage('');

    await fetch('/api/send-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderId: selectedDialog.id,
        text,
      }),
    });

    await loadMessages();
  }

  if (!selectedDialog) {
    return (
      <main className="flex h-screen items-center justify-center bg-slate-100 text-slate-900">
        Пока нет сообщений. Напиши странице в Facebook Messenger.
      </main>
    );
  }

  return (
    <main className="flex h-screen bg-slate-100 text-slate-900">
      <aside className="w-[340px] border-r bg-white">
        <div className="border-b p-5">
          <h1 className="text-2xl font-bold">AI CRM MVP</h1>
          <p className="mt-1 text-sm text-slate-500">
            Facebook Messenger / WhatsApp
          </p>

          <div className="mt-4 flex gap-2">
            {(['All', 'Facebook', 'WhatsApp'] as const).map((channel) => (
              <button
                key={channel}
                onClick={() => setChannelFilter(channel)}
                className={`rounded-full px-3 py-1 text-sm ${
                  channelFilter === channel
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {channel}
              </button>
            ))}
          </div>
        </div>

        <div>
          {filteredDialogs.map((dialog) => (
            <button
              key={dialog.id}
              onClick={() => setSelectedId(dialog.id)}
              className={`w-full border-b p-4 text-left hover:bg-slate-50 ${
                selectedId === dialog.id ? 'bg-slate-100' : 'bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-semibold">{dialog.name}</div>
                <div className="rounded-full bg-slate-200 px-2 py-1 text-xs">
                  {dialog.channel}
                </div>
              </div>

              <div className="mt-2 text-sm text-slate-600">
                Статус: {dialog.status}
              </div>

              <div className="mt-1 text-sm text-slate-600">
                ИИ: {dialog.aiEnabled ? 'включен' : 'выключен'}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="flex flex-1 flex-col">
        <header className="border-b bg-white p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">{selectedDialog.name}</h2>
              <p className="mt-1 text-sm text-slate-500">
                Канал: {selectedDialog.channel}
              </p>
            </div>

            <button
              onClick={toggleAi}
              className={`rounded-lg px-4 py-2 text-sm text-white ${
                selectedDialog.aiEnabled ? 'bg-red-600' : 'bg-slate-900'
              }`}
            >
              {selectedDialog.aiEnabled ? 'Выключить ИИ' : 'Включить ИИ'}
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm text-slate-500">Статус:</span>

            <select
              value={selectedDialog.status}
              onChange={(e) => changeStatus(e.target.value as Status)}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              <option>Новый</option>
              <option>В работе</option>
              <option>Отвечает ИИ</option>
              <option>Передан оператору</option>
              <option>Закрыт</option>
            </select>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-3xl space-y-4">
            {selectedDialog.messages.map((msg, index) => (
              <div
                key={index}
                className={`rounded-2xl p-4 shadow-sm ${
                  msg.sender === 'client'
                    ? 'bg-blue-100'
                    : msg.sender === 'ai'
                    ? 'bg-emerald-100'
                    : 'bg-yellow-100'
                }`}
              >
                <div className="mb-2 text-xs font-bold uppercase text-slate-500">
                  {msg.sender === 'client'
                    ? 'Клиент'
                    : msg.sender === 'ai'
                    ? 'ИИ'
                    : 'Оператор'}
                </div>

                <div className="text-slate-900">{msg.text}</div>
              </div>
            ))}
          </div>
        </div>

        <footer className="border-t bg-white p-5">
          <div className="flex gap-3">
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendOperatorMessage();
              }}
              placeholder="Введите ручной ответ оператора..."
              className="flex-1 rounded-xl border px-4 py-3 text-slate-900 outline-none focus:border-slate-900"
            />

            <button
              onClick={sendOperatorMessage}
              className="rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white"
            >
              Отправить
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}