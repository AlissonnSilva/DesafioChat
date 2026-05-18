import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService, ChatMessage } from './chat.service';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly chatService: ChatService) {}

  async handleConnection(client: Socket) {
    const username = this.getUsername(client);
    console.log(`${username} entrou no chat.`);

    const history = await this.safeFindAll();
    client.emit('chatHistory', history);

    this.server.emit('userStatus', {
      type: 'entrada',
      message: `${username} entrou no chat.`,
      time: this.getCurrentTime(),
    });
  }

  handleDisconnect(client: Socket) {
    const username = this.getUsername(client);
    console.log(`${username} saiu do chat.`);

    this.server.emit('userStatus', {
      type: 'saida',
      message: `${username} saiu do chat.`,
      time: this.getCurrentTime(),
    });
  }

  @SubscribeMessage('msgToServer')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sender?: string; message?: string },
  ) {
    const sender = data.sender?.trim() || this.getUsername(client);
    const message = data.message?.trim();

    if (!message) return;

    const savedMessage = await this.chatService.create({ sender, message });

    if (typeof savedMessage !== 'string') {
      this.server.emit('msgToClient', savedMessage);
    }
  }

  private async safeFindAll(): Promise<ChatMessage[]> {
    try {
      return await this.chatService.findAll();
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
      return [];
    }
  }

  private getUsername(client: Socket) {
    const username = client.handshake.auth?.username;

    if (typeof username === 'string' && username.trim()) {
      return username.trim();
    }

    return `Usuário ${client.id.slice(0, 5)}`;
  }

  private getCurrentTime() {
    return new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
