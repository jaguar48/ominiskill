import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/lesson',
})
export class LessonGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(LessonGateway.name);
  private rooms = new Map<string, any[]>();
  private socketLesson = new Map<string, string>();

  constructor(private jwtService: JwtService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    const lessonId = this.socketLesson.get(client.id);
    if (lessonId) {
      const room = (this.rooms.get(lessonId) || []).filter(p => p.socketId !== client.id);
      this.rooms.set(lessonId, room);
      this.socketLesson.delete(client.id);
      this.server.to(lessonId).emit('participant-left', { participants: room });
    }
  }

  @SubscribeMessage('join-room')
  handleJoin(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    try {
      const payload = this.jwtService.verify(data.token);
      const userId = payload.sub;
      client.join(data.lessonId);
      this.socketLesson.set(client.id, data.lessonId);

      const room = this.rooms.get(data.lessonId) || [];
      const existing = room.findIndex(p => p.userId === userId);
      if (existing >= 0) room.splice(existing, 1);
      const participant = { userId, name: data.name, role: data.role, socketId: client.id };
      room.push(participant);
      this.rooms.set(data.lessonId, room);

      this.server.to(data.lessonId).emit('participant-joined', { participant, participants: room });
      this.logger.log(`${data.name} (${data.role}) joined lesson ${data.lessonId}`);
      return { event: 'joined', participants: room };
    } catch (e) {
      client.emit('error', { message: 'Invalid token' });
    }
  }

  // ── Board content (teacher pushes to student) ─────────────
  @SubscribeMessage('board-update')
  handleBoard(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    this.logger.log(`Board update in lesson ${data.lessonId}: ${data.content?.type}`);
    client.to(data.lessonId).emit('board-update', data.content);
  }

  // ── Chat ──────────────────────────────────────────────────
  @SubscribeMessage('chat')
  handleChat(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    const msg = { from: data.from, role: data.role, message: data.message, timestamp: new Date().toISOString() };
    this.server.to(data.lessonId).emit('chat', msg);
  }

  // ── Material sharing ──────────────────────────────────────
  @SubscribeMessage('share-material')
  handleMaterial(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    client.to(data.lessonId).emit('material-shared', data.material);
  }

  // ── Raise hand ────────────────────────────────────────────
  @SubscribeMessage('raise-hand')
  handleHand(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    client.to(data.lessonId).emit('hand-raised', { name: data.name, raised: data.raised });
  }

  // ── Quiz answer ───────────────────────────────────────────
  @SubscribeMessage('quiz-answer')
  handleQuizAnswer(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    client.to(data.lessonId).emit('quiz-answer', data);
  }

  // ── End lesson ────────────────────────────────────────────
  @SubscribeMessage('end-lesson')
  handleEnd(@MessageBody() data: any) {
    this.server.to(data.lessonId).emit('lesson-ended');
  }
}