import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export type ChatMessage = {
  id: number;
  sender: string;
  message: string;
  time: string;
};

export type UserStatus = {
  type: 'entrada' | 'saida';
  message: string;
  time: string;
};

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';

export const useChat = (username: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [statusMessages, setStatusMessages] = useState<UserStatus[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const usernameRef = useRef(username);

  useEffect(() => {
    usernameRef.current = username;
  }, [username]);

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      auth: {
        username: usernameRef.current || 'Visitante',
      },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Erro ao conectar no WebSocket:', error.message);
      setIsConnected(false);
    });

    socket.on('chatHistory', (history: ChatMessage[]) => {
      setMessages(history);
    });

    socket.on('msgToClient', (newMsg: ChatMessage) => {
      setMessages((prev) => [...prev, newMsg]);
    });

    socket.on('userStatus', (status: UserStatus) => {
      setStatusMessages((prev) => [...prev, status]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const sendMessage = (sender: string, message: string) => {
    if (!socketRef.current?.connected) {
      console.error('Socket ainda não está conectado.');
      return;
    }

    socketRef.current.emit('msgToServer', { sender, message });
  };

  return { messages, statusMessages, sendMessage, isConnected };
};
