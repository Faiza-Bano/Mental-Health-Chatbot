// ─────────────────────────────────────────────
// Mental Health Chatbot - Frontend JS
// ChatGPT-style sidebar with chat history
// ─────────────────────────────────────────────

const chatContainer = document.getElementById('chat-messages') || document.getElementById('chatContainer');
const userInput = document.getElementById('user-input') || document.getElementById('userInput');
const sendBtn = document.getElementById('send-btn') || document.getElementById('sendBtn');
const charCount = document.getElementById('charCount');
const emotionBar = document.getElementById('emotionBar');
const emotionText = document.getElementById('emotionText');
const emotionIcon = document.getElementById('emotionIcon');

// ── Chat History State ──
let chatSessions = JSON.parse(localStorage.getItem('chatSessions') || '[]');
let activeChatId = null;

// Generate unique ID
function genId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ── Save chat sessions to localStorage ──
function saveSessions() {
    localStorage.setItem('chatSessions', JSON.stringify(chatSessions));
}

// ── Render history list in sidebar ──
function renderHistory() {
    const list = document.getElementById('chatHistoryList');
    if (!list) return; // Widget mein history nahi hai
    if (chatSessions.length === 0) {
        list.innerHTML = '<div class="history-empty">No chats yet. Start a conversation!</div>';
        return;
    }
    list.innerHTML = '';
    [...chatSessions].reverse().forEach(session => {
        const item = document.createElement('div');
        item.className = 'history-item' + (session.id === activeChatId? ' active' : '');
        item.dataset.id = session.id;
        item.innerHTML = `
            <i class="fas fa-comment-dots"></i>
            <span class="history-item-title" title="${escapeHtml(session.title)}">${escapeHtml(session.title)}</span>
        `;
        item.onclick = () => loadChat(session.id);
        list.appendChild(item);
    });
}

// ── Load a chat from history ──
function loadChat(id) {
    const session = chatSessions.find(s => s.id === id);
    if (!session) return;

    activeChatId = id;
    if (emotionBar) emotionBar.style.display = 'none';

    chatContainer.innerHTML = '';
    session.messages.forEach(msg => {
        addMessage(msg.content, msg.isUser, msg.time, false);
    });
    renderHistory();
    scrollToBottom();

    if (window.innerWidth <= 768) closeSidebarMobile();
}

// ── Start a new chat ──
function startNewChat() {
    activeChatId = null;
    if (chatContainer) chatContainer.innerHTML = '';
    if (emotionBar) emotionBar.style.display = 'none';

    // Welcome screen sirf full page pe dikhao
    if (document.getElementById('chatContainer')) {
        const welcome = document.createElement('div');
        welcome.className = 'welcome-screen';
        welcome.id = 'welcomeScreen';
        welcome.innerHTML = `
            <div class="welcome-icon"><i class="fas fa-heart-pulse"></i></div>
            <h1>Mental Health Chatbot</h1>
            <p>Your personal mental wellness companion — here to listen, support, and guide you.</p>
            <div class="welcome-cards">
                <div class="welcome-card" onclick="sendQuickMessage('I am feeling anxious today')">
                    <i class="fas fa-wind"></i><span>I'm feeling anxious</span>
                </div>
                <div class="welcome-card" onclick="sendQuickMessage('I need stress relief tips')">
                    <i class="fas fa-spa"></i><span>Stress relief tips</span>
                </div>
                <div class="welcome-card" onclick="sendQuickMessage('Help me with breathing exercises')">
                    <i class="fas fa-lungs"></i><span>Breathing exercises</span>
                </div>
                <div class="welcome-card" onclick="sendQuickMessage('I cannot sleep well lately')">
                    <i class="fas fa-moon"></i><span>Sleep problems</span>
                </div>
            </div>
        `;
        chatContainer.appendChild(welcome);
    }
    renderHistory();
    if (userInput) userInput.focus();

    if (window.innerWidth <= 768) closeSidebarMobile();
}

// ── Create/update session when first message is sent ──
function ensureActiveSession(firstUserMessage) {
    if (activeChatId) return;

    const title = firstUserMessage.length > 35
       ? firstUserMessage.substring(0, 35) + '…'
        : firstUserMessage;

    const newSession = {
        id: genId(),
        title: title,
        messages: [],
        createdAt: Date.now()
    };
    chatSessions.push(newSession);
    activeChatId = newSession.id;
    saveSessions();
    renderHistory();
}

// ── Add message to active session ──
function saveMessageToSession(content, isUser, time) {
    const session = chatSessions.find(s => s.id === activeChatId);
    if (session) {
        session.messages.push({ content, isUser, time });
        saveSessions();
    }
}

// ── Sidebar toggle ──
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    if (sidebar) sidebar.classList.toggle('open');
    if (overlay) overlay.classList.toggle('show');
}

function closeSidebarMobile() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
}

// ── Auto-resize textarea ──
if (userInput) {
    userInput.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        if (charCount) charCount.textContent = `${this.value.length}/1000`;
    });

    // ── Send on Enter ──
    userInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' &&!e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
}

// ── Quick message ──
function sendQuickMessage(text) {
    if (userInput) userInput.value = text;
    if (window.innerWidth <= 768) closeSidebarMobile();
    sendMessage();
}

// ── Format response ──
function formatResponse(text) {
    return text
       .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
       .replace(/\*(.*?)\*/g, '<em>$1</em>')
       .replace(/^• (.+)/gm, '<li>$1</li>')
       .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
       .replace(/---/g, '<hr>')
       .replace(/\n\n/g, '</p><p>')
       .replace(/\n/g, '<br>');
}

// ── Add message to chat UI ──
function addMessage(content, isUser = false, time = '', save = true) {
    const ws = document.getElementById('welcomeScreen');
    if (ws) ws.remove();

    const wrapper = document.createElement('div');
    wrapper.className = `message-wrapper ${isUser? 'user-wrapper' : 'bot-wrapper'}`;

    const avatar = document.createElement('div');
    avatar.className = `avatar ${isUser? 'user-avatar' : 'bot-avatar'}`;
    avatar.innerHTML = isUser
       ? '<i class="fas fa-user"></i>'
        : '<i class="fas fa-heart-pulse"></i>';

    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser? 'user-message' : 'bot-message'}`;

    const msgTime = time || getCurrentTime();

    if (isUser) {
        msgDiv.innerHTML = `<p>${escapeHtml(content)}</p>`;
    } else {
        msgDiv.innerHTML = `<p>${formatResponse(content)}</p>`;
    }

    const timeSpan = document.createElement('span');
    timeSpan.className = 'message-time';
    timeSpan.textContent = msgTime;
    msgDiv.appendChild(timeSpan);

    // Widget mein avatar nahi chahiye, sirf full page pe
    if (document.getElementById('chatContainer')) {
        wrapper.appendChild(avatar);
    }
    wrapper.appendChild(msgDiv);
    chatContainer.appendChild(wrapper);
    scrollToBottom();

    if (save && activeChatId) {
        saveMessageToSession(content, isUser, msgTime);
    }

    return wrapper;
}

// ── Typing indicator ──
function showTyping() {
    const typingDiv = document.createElement('div');
    typingDiv.id = 'typingIndicator';
    typingDiv.className = 'bot-message';
    typingDiv.innerHTML = '<i>Bot is typing...</i>';
    chatContainer.appendChild(typingDiv);
    scrollToBottom();
}

function hideTyping() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.remove();
}

// ── Emotion bar ──
const EMOTION_CONFIG = {
    anxiety: { icon: 'fa-wind', label: "Feeling anxious detected — breathing exercises may help", color: '#f59e0b' },
    depression: { icon: 'fa-cloud-rain', label: "Low mood detected — you're not alone 💜", color: '#8b5cf6' },
    anger: { icon: 'fa-fire', label: "Frustration detected — let's work through this together", color: '#ef4444' },
    positive: { icon: 'fa-sun', label: "Positive energy! Keep it up 🌟", color: '#10b981' },
    crisis: { icon: 'fa-phone-emergency', label: "Please consider reaching out to a crisis helpline", color: '#ef4444' },
    sleep: { icon: 'fa-moon', label: "Sleep issue detected — rest tips are available", color: '#6366f1' },
    loneliness: { icon: 'fa-heart', label: "Feeling isolated — you're not alone here 💙", color: '#3b82f6' },
    default: { icon: 'fa-comment-dots', label: "I'm here to listen 💙", color: '#2563eb' }
};

function updateEmotionBar(emotion) {
    if (!emotionBar ||!emotionIcon ||!emotionText) return;
    const config = EMOTION_CONFIG[emotion] || EMOTION_CONFIG.default;
    emotionIcon.className = `fas ${config.icon}`;
    emotionIcon.style.color = config.color;
    emotionText.textContent = config.label;
    emotionBar.style.display = 'block';
}

// ── Main send function - YAHAN ROUTE CHANGE KIYA HAI ──
async function sendMessage() {
    if (!userInput ||!sendBtn) return;
    const message = userInput.value.trim();
    if (!message || sendBtn.disabled) return;

    ensureActiveSession(message);
    addMessage(message, true);
    userInput.value = '';
    userInput.style.height = 'auto';
    if (charCount) charCount.textContent = '0/1000';

    sendBtn.disabled = true;
    userInput.disabled = true;
    showTyping();

    try {
        const response = await fetch('/api/chat', { // <-- YE LINE CHANGE HAI /chat se /api/chat
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });

        const data = await response.json();
        hideTyping();

        if (data.error) {
            addMessage("I'm sorry, something went wrong. Please try again. 💙", false, data.timestamp);
        } else {
            addMessage(data.response, false, data.timestamp);
            if (data.sentiment) updateEmotionBar(data.sentiment.toLowerCase());
        }

    } catch (err) {
        hideTyping();
        addMessage("I seem to be having trouble connecting. Please check your internet connection and try again. 💙", false);
        console.error('Chat error:', err);
    } finally {
        sendBtn.disabled = false;
        userInput.disabled = false;
        userInput.focus();
    }
}

// ── Clear current chat ──
async function clearCurrentChat() {
    if (!confirm('Clear this conversation?')) return;
    try { await fetch('/clear', { method: 'POST' }); } catch(e) {}
    if (activeChatId) {
        chatSessions = chatSessions.filter(s => s.id!== activeChatId);
        saveSessions();
    }
    startNewChat();
}

// ── Utilities ──
function scrollToBottom() {
    setTimeout(() => {
        if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
    }, 50);
}

function getCurrentTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ── Widget Toggle - Website ke liye naya ──
document.addEventListener('DOMContentLoaded', () => {
    const chatToggle = document.getElementById('chat-toggle');
    const chatBox = document.getElementById('chat-box');
    const closeChat = document.getElementById('close-chat');

    if (chatToggle && chatBox) {
        chatToggle.addEventListener('click', () => {
            chatBox.classList.toggle('d-none');
            chatToggle.classList.toggle('d-none');
        });
    }

    if (closeChat && chatBox && chatToggle) {
        closeChat.addEventListener('click', () => {
            chatBox.classList.add('d-none');
            chatToggle.classList.remove('d-none');
        });
    }

    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    renderHistory();
    if (userInput) userInput.focus();
});