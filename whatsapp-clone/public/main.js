let socket = null;
if (typeof io !== 'undefined') {
    socket = io();
} else {
    console.warn("Socket.io no está disponible (probablemente abriste el archivo directamente sin Node.js).");
    alert("Estás viendo el diseño visual, pero el Modo Multijugador/Tiempo Real no funcionará hasta que instales Node.js e inicies el servidor.");
}

// DOM Elements
const loginContainer = document.getElementById('login-container');
const appContainer = document.getElementById('app-container');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username-input');
const myName = document.getElementById('my-name');
const myAvatar = document.getElementById('my-avatar');
const themeToggle = document.getElementById('theme-toggle');

const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const chatMessages = document.getElementById('chat-messages');
const activeUsersList = document.getElementById('active-users-list');
const typingIndicator = document.getElementById('typing-indicator');
const sendBtn = document.getElementById('send-btn');
const micBtn = document.getElementById('mic-btn');

let currentUsername = '';
let typingTimeout = null;

// Initialize Theme
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);

themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    if (theme === 'dark') {
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
}

// Login
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    if (username) {
        currentUsername = username;
        myName.textContent = username;
        myAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=25D366&color=fff`;

        // Hide login, show app
        loginContainer.classList.add('hidden');
        appContainer.classList.remove('hidden');

        // Connect to socket with username
        if (socket) socket.emit('join_chat', username);

        // Focus on chat input
        setTimeout(() => messageInput.focus(), 100);
    }
});

// Send Message
messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (text) {
        if (socket) socket.emit('send_message', { text });
        // Simular mensaje visualmente si no hay servidor
        if (!socket) {
            appendMessage({ id: 'local', username: currentUsername, text: text, time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) }, 'sent');
            scrollToBottom();
        }
        messageInput.value = '';
        updateSendButtonState();
    }
});

messageInput.addEventListener('input', () => {
    updateSendButtonState();
    if (socket) socket.emit('typing');
});

function updateSendButtonState() {
    if (messageInput.value.trim().length > 0) {
        sendBtn.classList.add('active');
        sendBtn.style.display = 'block';
        micBtn.style.display = 'none';
    } else {
        sendBtn.classList.remove('active');
        sendBtn.style.display = 'none';
        micBtn.style.display = 'block';
    }
}

// Initial state for inputs
sendBtn.style.display = 'none';

// Socket Events
socket.on('receive_message', (msg) => {
    const isMine = msg.id === socket.id;
    appendMessage(msg, isMine ? 'sent' : 'received');
    scrollToBottom();
});

socket.on('user_joined', (username) => {
    appendSystemMessage(`${username} se ha unido al chat`);
    scrollToBottom();
});

socket.on('user_left', (username) => {
    appendSystemMessage(`${username} ha abandonado el chat`);
    scrollToBottom();
});

socket.on('active_users', (users) => {
    // We update the participants list, though we are sticking to a "General Room" model.
    // However, users like to see who is online.
    console.log('Usuarios activos:', users);
});

socket.on('user_typing', (username) => {
    typingIndicator.textContent = `${username} está escribiendo...`;
    typingIndicator.style.opacity = '1';

    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        typingIndicator.textContent = 'En línea';
    }, 2000); // Reset indicator after 2s of no typing
});

// UI Helpers
function appendMessage(msg, type) {
    const msgElement = document.createElement('div');
    msgElement.classList.add('message-container', type);

    const senderHtml = type === 'received' ? `<span class="message-sender">${escapeHtml(msg.username)}</span>` : '';

    msgElement.innerHTML = `
        <div class="message">
            ${senderHtml}
            <span class="message-text">${escapeHtml(msg.text)}</span>
            <span class="message-time">${msg.time}</span>
        </div>
    `;
    chatMessages.appendChild(msgElement);
}

function appendSystemMessage(text) {
    const msgElement = document.createElement('div');
    msgElement.classList.add('message-container', 'system');
    msgElement.innerHTML = `
        <div class="system-message">${escapeHtml(text)}</div>
    `;
    chatMessages.appendChild(msgElement);
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
