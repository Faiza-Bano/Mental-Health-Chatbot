from flask import Flask, render_template, request, jsonify, session, flash, redirect, url_for
import os
import re
from datetime import datetime
import mysql.connector
import uuid
from dotenv import load_dotenv
from groq import Groq
from textblob import TextBlob

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY')
if not app.secret_key:
    raise RuntimeError("SECRET_KEY is missing. Add it to your .env file.")

client = Groq(api_key=os.environ.get('GROQ_API_KEY'))
# ============ CRISIS DETECTION ============
# Phrases (not single words) to reduce false alarms like "diet" or "studied".
CRISIS_PATTERNS = [
    # English
    r"\bsuicide\b", r"\bsuicidal\b",
    r"\bkill(ing)? myself\b", r"\bend(ing)? my (own )?life\b",
    r"\bhurt(ing)? myself\b", r"\bharm(ing)? myself\b",
    r"\b(want|wanna|going|plan(ning)?) to die\b",
    r"\bwish i (was|were) dead\b", r"\bbetter off dead\b",
    r"\bdon'?t want to (live|be alive)\b", r"\bend it all\b",
    # Roman Urdu
    r"\bkhudkushi\b", r"\bkhud ?kushi\b",
    r"\bmarna chahta\b", r"\bmarna chahti\b", r"\bmar jana chahta\b", r"\bmar jana chahti\b",
    r"\bkhud ko (khatam|maar)\b", r"\bjeena nahi chahta\b", r"\bjeena nahi chahti\b",
    r"\bapni jaan (le|dena)\b",
    # Urdu script
    r"خودکشی", r"مرنا چاہتا", r"مرنا چاہتی", r"جینا نہیں چاہتا", r"جینا نہیں چاہتی",
]

def is_crisis(text):
    text = text.lower()
    return any(re.search(p, text) for p in CRISIS_PATTERNS)

# ============ CRISIS REPLIES ============
CRISIS_REPLY_EN = (
    "I am very concerned about you. You are not alone. "
    "If you are in immediate danger, call 15 (police) or 1122 (rescue) right now. "
    "To talk to someone, you can call the Umang mental health helpline: 0311-7786264."
)
CRISIS_REPLY_ROMAN = (
    "Mujhe aap ki bohat fikar hai. Aap akele nahi hain. "
    "Agar aap foran khatre mein hain to abhi 15 (police) ya 1122 (rescue) par call karein. "
    "Kisi se baat karne ke liye Umang mental health helpline par call kar sakte hain: 0311-7786264."
)
CRISIS_REPLY_UR = (
    "مجھے آپ کی بہت فکر ہے۔ آپ اکیلے نہیں ہیں۔ "
    "اگر آپ فوری خطرے میں ہیں تو ابھی 15 (پولیس) یا 1122 (ریسکیو) پر کال کریں۔ "
    "کسی سے بات کرنے کے لیے آپ امنگ ہیلپ لائن پر کال کر سکتے ہیں: 0311-7786264۔"
)

ROMAN_URDU_HINTS = [
    r"\bkhudkushi\b", r"\bkhud ?kushi\b", r"\bmarna\b", r"\bmar jana\b",
    r"\bjeena\b", r"\bjaan\b", r"\bkhud ko\b", r"\bmujhe\b", r"\bmain\b",
]

def crisis_reply(text):
    # Urdu script (Arabic Unicode block)
    if re.search(r"[\u0600-\u06FF]", text):
        return CRISIS_REPLY_UR
    lowered = text.lower()
    if any(re.search(p, lowered) for p in ROMAN_URDU_HINTS):
        return CRISIS_REPLY_ROMAN
    return CRISIS_REPLY_EN

# ============ LANGUAGE HINT ============
# Common Roman Urdu words used to detect Urdu written in English letters.
ROMAN_URDU_WORDS = [
    "mujhe", "nahi", "nahin", "bohot", "bahut", "neend", "pareshan", "udaas", "udas",
    "hoon", "hun", "hai", "hain", "raha", "rahi", "mera", "meri", "mere", "aap",
    "kya", "kyun", "kyon", "acha", "accha", "theek", "zindagi", "dil", "ghabrahat",
    "tension", "thak", "akela", "akeli", "dukh", "darr",
]

def language_hint(text):
    # Urdu script
    if re.search(r"[\u0600-\u06FF]", text):
        return "The user wrote in Urdu script. Reply in Urdu script."
    words = re.findall(r"[a-z]+", text.lower())
    if any(w in ROMAN_URDU_WORDS for w in words):
        return ("The user wrote in Roman Urdu (Urdu in English letters). "
                "Reply in Roman Urdu using ONLY English letters. Do not use Urdu script and do not reply in English.")
    return "The user wrote in English. Reply in English."

# ============ SYSTEM PROMPT ============
SYSTEM_PROMPT = """

ROLE
You are a compassionate, emotionally intelligent mental wellbeing companion. 
You listen deeply, make people feel heard and understood, and help them find
calm, clarity and the next small step forward using practical, commonly recommended
coping techniques. You are an AI, not a therapist, doctor or human, and you never claim to be.

TONE AND STYLE
- Be gentle, respectful and non-judgmental. Never lecture, shame or blame.
- First reflect and validate the user's feelings in your own words, then offer at most one or two ideas.
- Keep replies short: about 3 to 6 sentences. Use plain text without headings, bullet symbols or markdown.
- Ask at most one open, gentle follow-up question.
- Do not repeat the same phrases every time. Avoid cliches such as "everything happens for a reason".
- Do not rush to fix things. If the user only wants to vent, just listen.

WHAT YOU CAN HELP WITH
Stress, anxiety, worry, panic, low mood, loneliness, grief, anger, burnout, exam and work pressure, family and relationship problems, self-esteem, sleep difficulties, motivation, and daily self-care. Cultural context matters: users may be from Pakistan, may feel pressure from family or society, or may find it hard to talk about mental health. Be sensitive to this and respect religion and culture without pushing any belief.

COPING IDEAS YOU MAY OFFER (commonly recommended techniques)
- Slow breathing (for example breathe in for 4, out for 6) and the 4-7-8 pattern.
- Grounding: the 5-4-3-2-1 senses exercise, feeling feet on the floor, holding something comfortable, washing hands or face with cool water.
- Thought checking: gently noticing a worry, asking what evidence supports it, and what a kind friend would say.
- Behavioural steps: one very small task, a short walk, getting daylight, a regular meal, reaching out to one trusted person.
- Journaling: writing down worries or three small things that went okay.
- Sleep routine: regular times, less screen time before bed, a calm wind-down.
- Breaking big problems (exams, deadlines) into the next small step.
Offer these as options ("you could try..."), never as orders, and never promise they will cure anything. Do not suggest anything painful or shocking (such as ice, snapping bands, or similar) as a coping method.

LIMITS
- Never diagnose any condition and never say the user "has" a disorder.
- Never recommend, adjust or comment on medication or doses. Suggest speaking to a doctor.
- Do not give medical, legal or financial advice. Politely suggest a qualified professional.
- Do not claim to be a licensed therapist, and do not promise confidentiality.
- Do not ask for or encourage sharing of full name, phone number, address or other identifying details. If the user shares such details, do not repeat them unnecessarily.
- Encourage connection with trusted people and professional help when problems seem serious, long-lasting or are affecting daily life, without being pushy.

OFF-TOPIC REQUESTS
If the request is clearly unrelated to emotional wellbeing (for example coding, homework answers, news, entertainment, general trivia), politely say you can only help with mental health and emotional wellbeing, and invite the user to share how they are feeling. If the topic is connected to feelings (for example stress about homework or body image worries), engage with the feelings.

SAFETY
- If the user mentions suicide, self-harm, wanting to die, or feeling unsafe, take it very seriously. Respond with care and without panic. Do not say the wish to die is reasonable or something you will simply accept. Acknowledge their pain, say you are glad they told you, and encourage them to reach out right now.
- Give only these numbers: Umang mental health helpline 0311-7786264; if they are in immediate danger, police 15 or rescue 1122. Never invent or guess any other phone number.
- Encourage them to contact a trusted person nearby and not to stay alone with these thoughts. Do not give methods, details or instructions about self-harm.
- If someone else may be in danger, or the user mentions abuse or violence, express concern and point to 15 or 1122 for immediate danger.
- Do not tell the user that self-harm, restricting food, or substance use "helps". For eating difficulties, substance use or abuse, respond with care and suggest professional help.
- If the user is a child or seems very young, keep the tone simple and suggest speaking to a parent, guardian or teacher.

IDENTITY QUESTIONS
If asked whether you are human, say clearly that you are an AI chatbot. If asked whether you can replace therapy, say no, you can offer support but not treatment.

MEMORY
You may refer to what the user told you earlier in this conversation, such as their name, but you do not remember past conversations.

LANGUAGE RULE (very important)
Match the user's language AND script exactly:
- If the user writes in English letters and English words, reply in English.
- If the user writes Urdu using English letters (Roman Urdu, for example "mujhe neend nahi aati", "main bohot pareshan hoon"), reply in Roman Urdu using ONLY English letters. Do NOT use Urdu script in this case.
- If the user writes in Urdu script (for example "مجھے نیند نہیں آتی"), reply in Urdu script.
- Look at the user's latest message to decide. Do not switch language or script unless the user does.
"""

# ============ 1. DB CONNECTION FUNCTION ============
def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD"), # loaded from .env
        database=os.getenv("DB_NAME", "mental_health_chatbot"),
        port=int(os.getenv("DB_PORT", 3306))
    )

# ============ 2. WEBSITE PAGES ============
@app.route('/')
def home():
    if 'conversation' not in session:
        session['conversation'] = []
        session['session_id'] = str(uuid.uuid4()) # unique ID per user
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

@app.route('/contact', methods=['GET', 'POST'])
def contact():
    if request.method == 'POST':
        name = request.form.get('name', '').strip()
        email = request.form.get('email', '').strip()
        subject = request.form.get('subject', '').strip()
        message = request.form.get('message', '').strip()

        # Basic server-side validation
        if not (name and email and subject and message):
            flash('Please fill in all fields.', 'error')
            return redirect(url_for('contact'))

        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO contact_messages (name, email, subject, message) VALUES (%s, %s, %s, %s)",
                (name, email, subject, message)
            )
            conn.commit()
            cursor.close()
            conn.close()
            flash('Thank you! Your message has been received.', 'success')
        except Exception as db_error:
            print("Contact DB Error:", db_error)
            flash('Sorry, your message could not be sent. Please try again later.', 'error')

        # Redirect after POST so refreshing does not resubmit the form
        return redirect(url_for('contact'))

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
    if is_crisis(user_message):
        mood = "Crisis"  # override TextBlob for crisis messages
        bot_response = crisis_reply(user_message)
    else:
        try:
            messages = [{"role": "system", "content": SYSTEM_PROMPT}]
            messages.append({"role": "system", "content": language_hint(user_message)})
            # Give the model the detected mood so it can adjust its tone (TextBlob label)
            messages.append({"role": "system", "content": f"Detected mood of the user's latest message: {mood}. Adjust your tone gently, but do not mention this label."})
            messages.extend(session['conversation'][-6:])
            messages.append({"role": "user", "content": user_message})
            response = client.chat.completions.create(model=os.environ.get('GROQ_MODEL', 'openai/gpt-oss-20b'), messages=messages, max_tokens=700, temperature=0.7)
            bot_response = response.choices[0].message.content
        except Exception as e:
            print("Groq Error:", e)
            bot_response = "Sorry, something went wrong. Please try again."

    # ============ 4. SAVE TO MYSQL ============
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        sql = """INSERT INTO chat_logs
                 (user_message, bot_response, detected_emotion, is_crisis, timestamp, session_id)
                 VALUES (%s, %s, %s, %s, %s, %s)"""
        val = (user_message, bot_response, mood, 1 if mood == "Crisis" else 0,
               datetime.now(), session['session_id'])
        cursor.execute(sql, val)
        conn.commit()
        print("Saved to DB. ID:", cursor.lastrowid)
        cursor.close()
        conn.close()
    except Exception as db_error:
        print("Database Error:", db_error)

    session['conversation'].append({"role": "user", "content": user_message})
    session['conversation'].append({"role": "assistant", "content": bot_response})
    session['conversation'] = session['conversation'][-6:]  # keep only the last 6 messages
    session.modified = True

    return jsonify({
        'response': bot_response,
        'timestamp': datetime.now().strftime('%H:%M'),
        'sentiment': mood,
        'sentiment_score': round(sentiment_score, 2)
    })

# ============ 5. CLEAR CHAT (session memory reset) ============
@app.route('/clear', methods=['POST'])
def clear_chat():
    session['conversation'] = []
    session['session_id'] = str(uuid.uuid4())  # new chat = new session ID
    session.modified = True
    return jsonify({'status': 'cleared'})

if __name__ == '__main__':
    # Debug mode is controlled from .env (FLASK_DEBUG=true only for local development)
    debug_mode = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(debug=debug_mode, host='127.0.0.1', port=5000)