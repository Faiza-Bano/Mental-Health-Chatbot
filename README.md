> **Final Year Project (FYP)** | BSIT | Mental Health Support through AI-powered Conversation

A web-based mental health chatbot built with **Python (Flask)** + **HTML/CSS/JS** + **MySQL** that provides emotional support, stress-relief guidance, and mental wellness information through real-time conversation using **Groq Llama 3.1** and NLP.

---

## 📸 Features

- 💬 **Real-time chat** with AI-powered responses using Groq Llama 3.1
- 🧠 **Emotion detection** (anxiety, depression, crisis, sleep issues, etc.)
- 🌙 **Dark/Light Mode Toggle** with local storage persistence
- 💡 **Mental wellness tips** and coping strategies in Urdu & English
- 🆘 **Crisis helpline** information always visible - Umang, Rozan, Emergency 115
- ⚡ **Quick action buttons** for common emotions
- 🗄️ **MySQL logging** of all interactions with emotion tags
- 🔒 **Language consistency** - Bot replies in same language as user
- 📱 **Fully responsive** for mobile and desktop
- 🎨 **Modern UI** with smooth animations and sidebar navigation

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, JavaScript (Vanilla), Font Awesome 6 |
| Backend | Python 3.10+, Flask, Flask-CORS |
| Database | MySQL 8.0, mysql-connector-python |
| AI / NLP | Groq API with Llama-3.1-8b-instant + Rule-based emotion detection |
| Fonts & Icons | Google Fonts (Plus Jakarta Sans), Font Awesome 6 |
| Environment | python-dotenv for API key management |

---

## 📁 Project Structure
mental-health-chatbot/
│
├── app.py                  # Main Flask application + Groq integration
├── requirements.txt        # Python dependencies
├── .env.example            # Environment variables template
├── .gitignore
│
├── templates/
│   └── index.html          # Main chat UI with dark mode
│
├── static/
│   ├── css/
│   │   └── style.css       # All styling + dark mode
│   └── js/
│       └── chat.js         # Frontend chat logic + theme toggle
│
└── database/
    └── setup.sql           # MySQL database setup script
    
---

## ⚙️ Setup & Installation

### Step 1 – Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/mental-health-chatbot.git
cd mental-health-chatbot
Step 2 – Create Virtual Environmentbashpython -m venv venv
# Activate:
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate
Step 3 – Install Dependenciesbashpip 
install -r requirements.txt
Step 4 – Setup DatabaseOpen MySQL Workbench or MySQL terminalRun the setup script:
source database/setup.sql
Step 5 – Configure Environment
# Copy the example file
cp .env.example .env

# Edit .env with your details:
# - Set your MySQL password
# - Add your Groq API key
Open .env and fill in:
SECRET_KEY=any-random-secret-string
GROQ_API_KEY=gsk_...   # Get free key from console.groq.com
DB_HOST=localhost
DB_NAME=mental_health_chatbot
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_PORT=3306
Step 6 – Run the Application
python app.py
Open your browser: http://localhost:5000
🤖 Groq Integration
The chatbot uses Groq's Llama-3.1-8b-instant model for fast, intelligent responses.To enable AI-powered responses:Get a free API key from console.groq.comAdd it to your .env file: GROQ_API_KEY=gsk_...Restart the app 
Note: Bot also has rule-based fallback if API is unavailable.
🔒 Privacy & Ethics 
No personal data collected beyond conversation textAll data stored locally in your own MySQL instanceBot clearly states it is not a replacement for professional therapyCrisis resources always available in the sidebarLanguage-sensitive: Responds in user's language to maintain comfort
👩‍💻 Team
Saba Akhtar (BSIT-22-11-M)
Iqra Mureed (BSIT-22-32-M)
Faiza Bano (BSIT-22-51-M)
Supervisor: Mr. Muhammad Jasim Shah
⚠️ Disclaimer
This Mental Health Chatbot is an academic project intended for educational purposes. It provides emotional support only and is not a substitute for professional mental health care. If you or someone you know is in crisis, please contact a qualified mental health professional or emergency services at 115.
📄 License
This project is for academic/educational use. All rights reserved by the project team.