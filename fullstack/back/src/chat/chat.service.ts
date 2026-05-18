import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { UpdateChatDto } from './dto/update-chat.dto';

export type ChatMessage = {
  id: number;
  sender: string;
  message: string;
  time: string;
  createdAt: Date | string;
};

type MessageRow = {
  id: number;
  sender: string;
  message: string;
  createdAt: Date | string;
};

@Injectable()
export class ChatService implements OnModuleInit {
  private readonly logger = new Logger(ChatService.name);
  private fallbackMessages: ChatMessage[] = [];
  private fallbackId = 1;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      await this.ensureMessageTable();
    } catch (error) {
      this.logger.error('Não foi possível preparar a tabela Message. O chat continuará em memória até o banco funcionar.', error as Error);
    }
  }

  async create(data: { sender?: string; message?: string } | CreateChatDto): Promise<ChatMessage | string> {
    if (!('sender' in data) || !('message' in data)) {
      return 'This action adds a new chat';
    }

    const sender = data.sender?.trim() || 'Anônimo';
    const message = data.message?.trim() || '';

    if (!message) {
      return this.createFallbackMessage(sender, message);
    }

    try {
      await this.ensureMessageTable();

      await this.prisma.$executeRaw`
        INSERT INTO Message (sender, message)
        VALUES (${sender}, ${message})
      `;

      const rows = await this.prisma.$queryRaw<MessageRow[]>`
        SELECT id, sender, message, createdAt
        FROM Message
        WHERE id = last_insert_rowid()
        LIMIT 1
      `;

      return this.formatMessage(rows[0]);
    } catch (error) {
      this.logger.error('Erro ao salvar mensagem no banco. Usando memória temporária.', error as Error);
      return this.createFallbackMessage(sender, message);
    }
  }

  async findAll(): Promise<ChatMessage[]> {
    try {
      await this.ensureMessageTable();

      const messages = await this.prisma.$queryRaw<MessageRow[]>`
        SELECT id, sender, message, createdAt
        FROM Message
        ORDER BY createdAt ASC, id ASC
      `;

      return messages.map((message) => this.formatMessage(message));
    } catch (error) {
      this.logger.error('Erro ao carregar histórico do banco. Usando memória temporária.', error as Error);
      return this.fallbackMessages;
    }
  }

  // Métodos abaixo foram mantidos apenas para não quebrar o controller REST gerado pelo Nest.
  findOne(id: number) {
    return `This action returns a #${id} chat`;
  }

  update(id: number, updateChatDto: UpdateChatDto) {
    return `This action updates a #${id} chat`;
  }

  remove(id: number) {
    return `This action removes a #${id} chat`;
  }

  private async ensureMessageTable() {
    await this.prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS Message (
        id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
        sender TEXT NOT NULL,
        message TEXT NOT NULL,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `;
  }

  private createFallbackMessage(sender: string, message: string): ChatMessage {
    const createdAt = new Date();
    const formatted = this.formatMessage({
      id: this.fallbackId++,
      sender,
      message,
      createdAt,
    });

    this.fallbackMessages.push(formatted);
    return formatted;
  }

  private formatMessage(message: MessageRow): ChatMessage {
    const createdAt = new Date(message.createdAt);

    return {
      ...message,
      createdAt,
      time: createdAt.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }
}
