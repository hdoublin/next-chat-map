export interface Author {
    id: number;
    username: string;
    firstname?: string;
    lastname?: string;
    avatar?: string;
    status?: string;
    description?: string;
    availability?: string;
    zip?: string;
    address?: string;
    archived?: string; //number[];    // parsed from JSON string
    connected?: string; //number[];   // parsed from JSON string
}

export interface Message {
    id: number;
    content: string;
    author: Author;
    createdAt: string;
    position?: any;
    image?: string;
}

interface RawMessage {
    id: number;
    message: string;
    created_date: string;
    position?: any;
    image?: string;
    user: Author;
}

export const transformMessage = (message: RawMessage) => {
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