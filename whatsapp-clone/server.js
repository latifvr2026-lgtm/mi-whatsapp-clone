const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Store active users
const users = new Map();

io.on('connection', (socket) => {
    console.log('Un usuario se ha conectado:', socket.id);

    // Handle user joining
    socket.on('join_chat', (username) => {
        users.set(socket.id, username);
        // Notify others that a user joined
        socket.broadcast.emit('user_joined', username);
        // Send current active users list to the new user
        io.emit('active_users', Array.from(users.values()));
    });

    // Handle incoming messages
    socket.on('send_message', (messageData) => {
        const username = users.get(socket.id) || 'Anónimo';
        const msg = {
            id: socket.id,
            username: username,
            text: messageData.text,
            time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
        };
        // Broadcast message to everyone including sender
        io.emit('receive_message', msg);
    });

    // Handle user typing
    socket.on('typing', () => {
        const username = users.get(socket.id);
        if (username) {
            socket.broadcast.emit('user_typing', username);
        }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
        const username = users.get(socket.id);
        if (username) {
            users.delete(socket.id);
            io.emit('user_left', username);
            io.emit('active_users', Array.from(users.values()));
        }
        console.log('Usuario desconectado:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
