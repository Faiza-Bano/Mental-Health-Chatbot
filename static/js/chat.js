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
    if (!list) return; // the history list only exists on the full chat page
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
async function startNewChat() {
    // Reset the server-side conversation memory for the new chat
    try { await fetch('/clear', { method: 'POST' }); } catch (e) {}
    activeChatId = null;
    if (chatContainer) chatContainer.innerHTML = '';
    if (emotionBar) emotionBar.style.display = 'none';
    // Show the welcome screen only on the full chat page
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
    if (sidebar) sidebar.classList.toggle('active');
    if (overlay) overlay.classList.toggle('active');
}

function closeSidebarMobile() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    if (sidebar) sidebar.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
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

    // Show the avatar only on the full chat page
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
    // Typing indicator: bot avatar + three animated dots
    const wrapper = document.createElement('div');
    wrapper.id = 'typingIndicator';
    wrapper.className = 'message-wrapper bot-wrapper';

    // Avatar only on the full chat page (same rule as addMessage)
    if (document.getElementById('chatContainer')) {
        const avatar = document.createElement('div');
        avatar.className = 'avatar bot-avatar';
        avatar.innerHTML = '<i class="fas fa-heart-pulse"></i>';
        wrapper.appendChild(avatar);
    }

    const bubble = document.createElement('div');
    bubble.className = 'message bot-message typing-message';
    bubble.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    wrapper.appendChild(bubble);

    chatContainer.appendChild(wrapper);
    scrollToBottom();
}

function hideTyping() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.remove();
}

// ── Emotion bar ──
const EMOTION_CONFIG = {
    positive: { icon: 'fa-sun', label: "Positive energy! Keep it up 🌟", color: '#10b981' },
    negative: { icon: 'fa-cloud-rain', label: "Negative mood detected. I'm here to listen 💙", color: '#8b5cf6' },
    neutral: { icon: 'fa-comment-dots', label: "Neutral mood. Feel free to share more 💙", color: '#2563eb' },
    crisis: { icon: 'fa-phone', label: "Please consider reaching out to a helpline", color: '#ef4444' },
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

// Main send function 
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
        const response = await fetch('/api/chat', {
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

// ── Page init ──
document.addEventListener('DOMContentLoaded', () => {
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    renderHistory();
    if (userInput) userInput.focus();
});