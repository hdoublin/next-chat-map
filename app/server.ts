import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { IncomingMessage, ServerResponse } from 'http';
import { receive, transformMessage } from '@/lib/message-service';
import { Message } from '@/types/chat';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const socketMap: Record<string, Socket> = {};
const channelMap: Record<string, string[]> = {};

app.prepare().then(() => {
    const server = createServer((req: IncomingMessage, res: ServerResponse) => {
        const parsedUrl = parse(req.url || '', true);
        handle(req, res, parsedUrl);
    });

    const io = new SocketIOServer(server);

    io.on('connection', (socket: Socket) => {
        console.log('server: connected');
        socketMap[socket.id] = socket;

        socket.on('disconnect', () => {
            console.log('server: disconnected');
            delete socketMap[socket.id];
        });

        socket.on('client-message', async (message: any) => {
            try {
                const dbMessage = await receive(message);
                const persistedMessage: Message = transformMessage(dbMessage);
                broadcast(socket.id, message.channel, persistedMessage);
            } catch (error) {
                console.error('Failed to handle client-message:', error);
            }
        });

        socket.on('client-channel', (channel: string) => {
            if (!channelMap[channel]) {
                channelMap[channel] = [];
            }
            if (!channelMap[channel].includes(socket.id)) {
                channelMap[channel].unshift(socket.id);
            }
        });

        socket.on('switch-channel', (newChannel: string) => {
            socket.leave(socket.data.currentChannel);
            socket.join(newChannel);
            socket.data.currentChannel = newChannel;
            console.log(`Switched to channel: ${newChannel}`);
        });
    });

    server.listen(3000, (err?: Error) => {
        if (err) throw err;
        console.log('> Ready on http://localhost:3000');
    });
});

const broadcast = (senderId: string, channel: string, message: Message) => {
    const receivers = channelMap[channel];
    if (!receivers) return;

    for (const receiverId of receivers) {
        const socket = socketMap[receiverId];
        if (!socket) continue;

        if (channel.includes('-')) {
            socket.emit('private-server-message', message);
        } else {
            socket.emit('server-message', message);
        }
    }
};
