import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:5000'],
    credentials: true,
  },
})
export class WebsocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets: Map<string, string[]> = new Map();

  constructor(private jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token;
      if (!token) {
        client.disconnect();
        return;
      }

      const decoded = this.jwtService.verify(token);
      const userId = decoded.sub;

      client.data.userId = userId;

      const sockets = this.userSockets.get(userId) || [];
      sockets.push(client.id);
      this.userSockets.set(userId, sockets);

      console.log(`✅ User ${userId} connected: ${client.id}`);
    } catch (error) {
      console.error('WebSocket connection error:', error);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    if (userId) {
      const sockets = this.userSockets.get(userId) || [];
      const filtered = sockets.filter((id) => id !== client.id);
      
      if (filtered.length === 0) {
        this.userSockets.delete(userId);
      } else {
        this.userSockets.set(userId, filtered);
      }

      console.log(`❌ User ${userId} disconnected: ${client.id}`);
    }
  }

  @SubscribeMessage('joinProblem')
  handleJoinProblem(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { problemId: string },
  ) {
    client.join(`problem:${data.problemId}`);
    console.log(`User ${client.data.userId} joined problem ${data.problemId}`);
  }

  @SubscribeMessage('leaveProblem')
  handleLeaveProblem(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { problemId: string },
  ) {
    client.leave(`problem:${data.problemId}`);
    console.log(`User ${client.data.userId} left problem ${data.problemId}`);
  }

  // Emit submission status update to user
  emitSubmissionUpdate(userId: string, submission: any) {
    const sockets = this.userSockets.get(userId);
    if (sockets) {
      sockets.forEach((socketId) => {
        this.server.to(socketId).emit('submissionUpdate', submission);
      });
    }
  }

  // Emit to all users in a problem room
  emitToProblem(problemId: string, event: string, data: any) {
    this.server.to(`problem:${problemId}`).emit(event, data);
  }

  // Broadcast to all connected users
  broadcast(event: string, data: any) {
    this.server.emit(event, data);
  }
}