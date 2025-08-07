const { PrismaClient } = require('@prisma/client');
import { Message } from "@/types";
import moment from "moment";

const db = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

const getOrCreate = (zipcode: string) => {
  // const zipcode = zip.substring(0, 5);

  const channel = db.channel.upsert({
    create: {
      zipcode,
      name: zipcode,
    },
    update: {
      zipcode,
      name: zipcode,
    },
    where: {
      zipcode,
    },
  });
  return channel;
};

const getUser = async (userId: number) => {
  const user = await db.user.findFirst({
    where: {
      username: userId,
    },
  });
  return user.id;
};

export const receive = async (message: any) => {
  let channel;

  if (message.isPrivate && message.recipientId) {
    // Handle private message
    const senderId = await getUser(message.sender);
    if (!senderId) throw new Error('Sender not found');

    // Get or create private channel
    channel = await db.channel.findFirst({
      where: {
        type: 'private',
        OR: [
          { participant_1: senderId, participant_2: message.recipientId },
          { participant_1: message.recipientId, participant_2: senderId },
        ],
      },
    });

    if (!channel) {
      channel = await db.channel.create({
        data: {
          name: 'Private Chat',
          zipcode: '',
          type: 'private',
          participant_1: senderId,
          participant_2: message.recipientId,
        },
      });
    }
  } else {
    // Handle public message - channel is zipcode
    channel = await getOrCreate(message.channel);
  }

  const userId = await getUser(message.sender);

  const payload = {
    created_date: moment().toISOString(),
    user_id: userId,
    message: message.message,
    channel_id: channel.id,
    position: message.position,
    image: message.image || ''
  };

  const createdMessage = await db.message.create({
    data: payload,
    include: {
      user: true,
    },
  });

  return createdMessage;
};


export const transformMessage = (message: any) => {
  const sender = message.user;

  return {
    id: message.id,
    content: message.message,
    author: {
      name: `${sender.firstname} ${sender.lastname}`.trim(),
      avatar: sender.avatar,
      status: sender.status,
      description: sender.description,
      username: sender.username,
      availability: sender.availability,
      id: sender.id,
      zip: sender.zip,
      address: sender.address,
      archived: JSON.parse(sender.archived || "[]"),
      connected: JSON.parse(sender.connected || "[]"),
    },
    createdAt: message.created_date,
    position: message.position,
    image: message.image
  };
};

module.exports = {
  receive,
  transformMessage,
};