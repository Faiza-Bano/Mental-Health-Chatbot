# Mental Health Support Chatbot

A web chatbot that gives emotional support and basic self-care guidance in English, Roman Urdu and Urdu. We built it as our BSIT Final Year Project at Emerson University Multan.

It uses Flask for the backend, MySQL for logging, TextBlob for a simple mood label, and the Groq API (`openai/gpt-oss-20b`) to generate replies.

**Please note:** this is an academic project. It is not a therapist, not a medical tool, and not a replacement for professional help.

## Why we built it

In Pakistan, many people struggle with stress, anxiety or low mood but find it hard to talk to anyone, because of cost, distance or stigma. We wanted to make something small and free that can listen at any hour, answer in the language people actually speak, and point them to real helplines when things are serious.

## What it does

- Chat with an AI that replies in the same language and script you write in (English, Roman Urdu or Urdu script).
- Each message gets a basic mood label (positive, negative or neutral) from TextBlob. We also pass that label to the model so it can adjust its tone.
- If a message looks like a crisis (for example "I want to die" or "khudkushi"), the AI is skipped and a fixed, caring reply with helpline numbers is shown instead.
- The bot remembers the last 6 messages of the current chat.
- Chat history sidebar, New Chat, Clear Chat, dark/light mode, and quick-start buttons.
- Information pages on anxiety, depression, stress and self-care, plus Resources, Emergency, FAQ, Privacy, Terms and a contact form.
- Every chat exchange is saved in MySQL with a mood label, a crisis flag, a time and a random session ID.

## How a message travels

1. The browser sends the message to `POST /api/chat`.
2. Flask labels the mood with TextBlob.
3. Flask checks for crisis phrases. If it finds one, it returns the fixed reply and stops.
4. Otherwise it builds the prompt (our system prompt, a language hint, the mood label,    the last 6 messages and the new message) and calls the Groq API.
5. The exchange is saved to MySQL and the reply goes back to the browser.

## Helplines used in the project

- Umang (mental health): 0311-7786264
- Rozan counselling: 0304-111-1741 (weekdays, office hours)
- Police: 15
- Rescue / ambulance: 1122 (only in some areas)

We checked these numbers while building the project, but numbers can change, so please verify before depending on them.

## What data is stored, and where

We want to be clear about this:

- **MySQL database:** chat messages, bot replies, mood label, crisis flag, timestamp and a random session ID. Contact form entries (name, email, subject, message) also go here.
- **Your browser:** the chat history list in the sidebar and your theme choice (localStorage).
- **Session cookie:** the last few messages, so the bot can follow the conversation.
- **Groq (third party):** each message, along with the recent conversation, is sent to Groq to generate a reply.

The app never asks for your name or an account, but if someone types personal details into a message, those are stored too. The Privacy page on the site says the same thing.

## Tech stack

- Python 3.10+, Flask 3.0
- Groq API (`openai/gpt-oss-20b`), Groq Python SDK 0.9.0
- TextBlob
- MySQL 8 or MariaDB 10.4+ with `mysql-connector-python`
- HTML, CSS, JavaScript, Bootstrap 5.3 and Bootstrap Icons on the website pages
- Custom CSS and Font Awesome 6 on the chat page
- python-dotenv for settings, Gunicorn (optional, Linux hosting only)

About the model: we started with `llama-3.1-8b-instant`, but Groq later deprecated it, so we moved to `openai/gpt-oss-20b`. The model name now lives in the `.env` file, so a future change needs no code edit.

## Screenshots

### Home Page
![Home Page](screenshots/home.png)

### About Page
![About Page](screenshots/about.png)

### Anxiety Support
![Anxiety Page](screenshots/anxiety.png)

### Depression Support
![Depression Page](screenshots/depression.png)

### Stress Support
![Stress Page](screenshots/stress.png)

### Self-Care
![Self-Care Page](screenshots/self-care.png)

### How It Works
![How It Works](screenshots/how_it_works.png)

## Project structure

```
Mental-Health-Chatbot/
  app.py                 main Flask app (routes, crisis check, prompt, Groq call, DB   logging)
  requirements.txt
  .env.example           copy this to .env and fill it in
  database/setup.sql     creates the database and tables
  static/css/style.css   chat page styles
  static/js/chat.js      chat logic, history, mood bar
  templates/             all HTML pages (base, index, chat, about, anxiety,
                         depression, stress, selfcare, resources, emergency,
                         faq, how_it_works, contact, privacy, terms)
```

## Running it on your computer

You need Python 3.10 or newer, MySQL or MariaDB, and a free Groq API key from console.groq.com.

```bash
git clone https://github.com/Faiza-Bano/Mental-Health-Chatbot.git
cd Mental-Health-Chatbot

python -m venv venv

# Windows PowerShell
.\venv\Scripts\Activate.ps1

# Windows CMD
venv\Scripts\activate.bat

# macOS / Linux
source venv/bin/activate
pip install -r requirements.txt
```

## Set up the MySQL database

1. Install MySQL Server and MySQL Workbench.
2. Start the MySQL Server and open MySQL Workbench.
3. Connect to your local MySQL server.
4. Open the `database/setup.sql` file in MySQL Workbench.
5. Execute the SQL script to create the database and required tables.
6. Verify that the `mental_health_chatbot` database and its tables have been created successfully.

Then copy `.env.example` to `.env` (`copy .env.example .env` on Windows, `cp .env.example .env` on macOS/Linux) and fill it in:

| Setting | Meaning |
|---|---|
| `SECRET_KEY` | any long random string (the app will not start without it) |
| `GROQ_API_KEY` | your Groq key |
| `GROQ_MODEL` | `openai/gpt-oss-20b` |
| `DB_HOST`, `DB_PORT` | usually `localhost` and `3306` |
| `DB_USER`, `DB_PASSWORD` | your own MySQL login |
| `DB_NAME` | `mental_health_chatbot` |
| `FLASK_DEBUG` | `true` only while developing |

Start it with:

```bash
python app.py
```

and open http://127.0.0.1:5000. Never upload your real `.env` file. It is already in `.gitignore`.

For Linux hosting you can run `gunicorn app:app` instead. On your own computer, `python app.py` is enough.

## Pages and API

Pages: `/`, `/chat`, `/about`, `/anxiety`, `/depression`, `/stress`, `/selfcare`, `/resources`, `/emergency`, `/faq`, `/how-it-works`, `/contact`, `/privacy`, `/terms`.

`POST /api/chat` takes `{"message": "..."}` and returns:

```json
{
  "response": "...",
  "timestamp": "14:32",
  "sentiment": "Negative",
  "sentiment_score": -0.31
}
```

`sentiment` is Positive, Negative, Neutral or Crisis.
`POST /clear` resets the bot's memory for a new chat.

## Database

`chat_logs` and `contact_messages` are used by the app. `admin_users`, `user_feedback` and the `emotion_stats` view are in the schema because we planned an admin dashboard and feedback ratings, but they are not connected yet. The `detected_emotion` column holds the mood label (Positive, Negative, Neutral) or "Crisis".

## Limitations

- TextBlob only looks at individual words, so it is often wrong (for example "stressed" can score as positive), and it mostly returns Neutral for Urdu and Roman Urdu.
- Crisis detection uses a fixed list of phrases. It will miss indirect or unusual wording.
- Roman Urdu is spotted using a word list, and Urdu-script replies are sometimes weaker than English ones.
- The bot needs internet and a working Groq key, and it is limited by Groq's free tier. If the call fails, the user only sees a general error message.
- It remembers only the last 6 messages and nothing from earlier chats.
- Chat logs are stored as plain text, and messages pass through a third-party API.
- The contact form has no CSRF protection, and there is no login or admin page yet.
- Some images on the website are loaded from external stock-photo links.
- It has not been tested clinically, and it does not diagnose anything.

## Ideas for later

User accounts and saved history, an admin dashboard with mood statistics, feedback ratings, an Urdu-aware sentiment model, stronger crisis detection, voice input, and hosting online.

## Team

- Saba Akhtar (BSIT-22-11-M): lead developer and designer
- Iqra Mureed (BSIT-22-32-M): AI and backend
- Faiza Bano (BSIT-22-51-M): research and conversation design

Supervisor: Mr. Muhammad Jasim Shah

## Disclaimer

This chatbot is an academic project and gives emotional support and general information only. It does not diagnose or treat anything. If you or someone you know is in danger, call 15 or 1122 right away, or contact a qualified professional.

For academic and educational use. All rights reserved by the project team.