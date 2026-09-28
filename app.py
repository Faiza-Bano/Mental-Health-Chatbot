from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
import os
from datetime import datetime
import mysql.connector
import uuid
from dotenv import load_dotenv
from groq import Groq
from textblob import TextBlob

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'secret-123')
CORS(app)

client = Groq(api_key=os.environ.get('GROQ_API_KEY'))

# ============ 1. DB CONNECTION FUNCTION ============
def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD"), #.env se aayega
        database=os.getenv("DB_NAME", "mental_health_chatbot"),
        port=int(os.getenv("DB_PORT", 3306))
    )

# ============ 2. WEBSITE PAGES ============
@app.route('/')
def home():
    if 'conversation' not in session:
        session['conversation'] = []
        session['session_id'] = str(uuid.uuid4()) # Har user ko unique ID
    return render_template('index.html')

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/chat')
def chat_page():
    return render_template('chat.html')

@app.route('/anxiety')
def anxiety():
    return render_template('anxiety.html')

@app.route('/depression')
def depression():
    return render_template('depression.html')

@app.route('/stress')
def stress():
    return render_template('stress.html')

@app.route('/resources')
def resources():
    return render_template('resources.html')

@app.route('/emergency')
def emergency():
    return render_template('emergency.html')

@app.route('/contact')
def contact():
    return render_template('contact.html')

@app.route('/faq')
def faq():
    return render_template('faq.html')

@app.route('/privacy')
def privacy():
    return render_template('privacy.html')

@app.route('/terms')
def terms():
    return render_template('terms.html')

@app.route('/selfcare')
def selfcare():
    return render_template('selfcare.html')

@app.route('/how-it-works')
def how_it_works():
    return render_template('how_it_works.html')

# ============ 3. CHATBOT API ============
@app.route('/api/chat', methods=['POST'])
def api_chat():
    data = request.get_json()
    user_message = data.get('message', '').strip()

    if not user_message:
        return jsonify({'response': 'Please type a message'}), 400

    if 'conversation' not in session:
        session['conversation'] = []
        session['session_id'] = str(uuid.uuid4())

    # Sentiment Analysis
    blob = TextBlob(user_message)
    sentiment_score = blob.sentiment.polarity
    mood = "Positive" if sentiment_score > 0.1 else "Negative" if sentiment_score < -0.1 else "Neutral"

    print(f"User: {user_message} | Mood: {mood}")

    # Emergency Check
    emergency_words = ['suicide', 'kill myself', 'end my life', 'hurt myself', 'die', 'killing myself']
    if any(word in user_message.lower() for word in emergency_words):
        bot_response = "As a Mental Health Chatbot, I am very concerned. You are not alone. Please contact: Mental Health Helpline 1166 or Emergency 1122."
    else:
        try:
            messages = [{"role": "system", "content": (
                "You are a Mental Health Support Chatbot. Your ONLY purpose is to talk about "
                "mental health, emotions, stress, anxiety, depression, self-care, and related "
                "wellbeing topics. Keep replies short, supportive and empathetic. Never give a "
                "medical diagnosis. "
                "If the user asks about anything unrelated to mental health or emotional wellbeing "
                "(for example: general knowledge, coding, homework, news, entertainment, or any other "
                "off-topic subject), politely decline and say you are only able to discuss mental "
                "health and emotional wellbeing, then gently redirect the conversation back to how "
                "the user is feeling."
            )}]
            messages.extend(session['conversation'][-6:])
            messages.append({"role": "user", "content": user_message})
            response = client.chat.completions.create(model="openai/gpt-oss-20b", messages=messages, max_tokens=250, temperature=0.7)
            bot_response = response.choices[0].message.content
        except Exception as e:
            print("Groq Error:", e)
            bot_response = "Sorry, something went wrong. Please try again."

    # ============ 4. SAVE TO MYSQL ============
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        sql = """INSERT INTO chat_logs
                 (user_message, bot_response, detected_emotion, timestamp, session_id)
                 VALUES (%s, %s, %s, %s, %s)"""
        val = (user_message, bot_response, mood, datetime.now(), session['session_id'])
        cursor.execute(sql, val)
        conn.commit()
        print("DB me save ho gaya ✅ ID:", cursor.lastrowid)
        cursor.close()
        conn.close()
    except Exception as db_error:
        print("Database Error:", db_error)

    session['conversation'].append({"role": "user", "content": user_message})
    session['conversation'].append({"role": "assistant", "content": bot_response})
    session.modified = True

    return jsonify({
        'response': bot_response,
        'timestamp': datetime.now().strftime('%H:%M'),
        'sentiment': mood,
        'sentiment_score': round(sentiment_score, 2)
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)