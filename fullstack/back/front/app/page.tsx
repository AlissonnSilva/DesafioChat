'use client';

import { FormEvent, useState } from 'react';
import { useChat } from '../hooks/useChat';

export default function Home() {
  const [sender, setSender] = useState('Você');
  const [message, setMessage] = useState('');
  const { messages, statusMessages, sendMessage, isConnected } = useChat(sender);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!message.trim()) return;

    sendMessage(sender, message);
    setMessage('');
  }

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-8 text-zinc-900">
      <section className="mx-auto flex max-w-3xl flex-col rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="mb-1 text-2xl font-bold">Chat em tempo real</h1>
        <p className="mb-2 text-sm text-zinc-500">
          Mensagens salvas no banco e carregadas ao conectar.
        </p>

        <p className={`mb-4 text-sm font-semibold ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
          {isConnected ? 'Conectado ao servidor' : 'Desconectado do servidor'}
        </p>

        <label className="mb-4 flex flex-col gap-1 text-sm font-medium">
          Seu nome
          <input
            className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-blue-500"
            value={sender}
            onChange={(event) => setSender(event.target.value)}
            placeholder="Digite seu nome"
          />
        </label>

        <div className="mb-4 h-96 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          {statusMessages.map((status, index) => (
            <p key={`${status.time}-${index}`} className="mb-2 text-center text-xs text-zinc-500">
              {status.time} - {status.message}
            </p>
          ))}

          {messages.map((msg) => {
            const isMine = msg.sender.trim().toLowerCase() === sender.trim().toLowerCase();

            return (
              <div
                key={msg.id}
                className={`mb-3 flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 shadow-sm ${
                    isMine
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-zinc-800 border border-zinc-200'
                  }`}
                >
                  <p className="text-xs font-semibold opacity-80">
                    {isMine ? 'Você' : msg.sender} • {msg.time}
                  </p>
                  <p className="break-words text-sm">{msg.message}</p>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-blue-500"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Digite sua mensagem..."
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
          >
            Enviar
          </button>
        </form>
      </section>
    </main>
  );
}
