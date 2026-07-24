from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import sqlite3, hashlib, os, json, requests

app = Flask(__name__, static_folder='../frontend')
CORS(app)
DB_PATH = 'interview.db'

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
        target_role TEXT DEFAULT 'Software Engineer',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP)''')
    c.execute('''CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
        session_type TEXT, difficulty TEXT, total_questions INTEGER,
        answered_count INTEGER DEFAULT 0, overall_score INTEGER DEFAULT 0,
        technical_score INTEGER DEFAULT 0, comm_score INTEGER DEFAULT 0,
        completeness INTEGER DEFAULT 0, duration_secs INTEGER DEFAULT 0,
        started_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id))''')
    c.execute('''CREATE TABLE IF NOT EXISTS responses (
        id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER,
        user_id INTEGER, question_text TEXT, answer_text TEXT,
        overall_score INTEGER DEFAULT 0, technical_score INTEGER DEFAULT 0,
        comm_score INTEGER DEFAULT 0, completeness INTEGER DEFAULT 0,
        feedback_text TEXT, improvements TEXT,
        answered_at TEXT DEFAULT CURRENT_TIMESTAMP)''')
    conn.commit(); conn.close()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def hash_pw(pw): return hashlib.sha256(pw.encode()).hexdigest()

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    d = request.get_json()
    name, email, password, role = d.get('name','').strip(), d.get('email','').strip().lower(), d.get('password',''), d.get('role','Software Engineer')
    if not all([name, email, password]): return jsonify({'error': 'All fields required'}), 400
    conn = get_db()
    try:
        conn.execute('INSERT INTO users (name,email,password,target_role) VALUES (?,?,?,?)', (name, email, hash_pw(password), role))
        conn.commit()
        user = conn.execute('SELECT * FROM users WHERE email=?', (email,)).fetchone()
        return jsonify({'success': True, 'user': {'id': user['id'], 'name': user['name'], 'email': user['email']}}), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Email already registered'}), 409
    finally: conn.close()

@app.route('/api/auth/login', methods=['POST'])
def login():
    d = request.get_json()
    email, password = d.get('email','').lower(), d.get('password','')
    conn = get_db()
    user = conn.execute('SELECT * FROM users WHERE email=? AND password=?', (email, hash_pw(password))).fetchone()
    conn.close()
    if not user: return jsonify({'error': 'Invalid credentials'}), 401
    return jsonify({'success': True, 'user': {'id': user['id'], 'name': user['name'], 'email': user['email']}})

@app.route('/api/session/save', methods=['POST'])
def save_session():
    d = request.get_json()
    user_id, result = d.get('userId'), d.get('result', {})
    conn = get_db()
    try:
        cur = conn.execute('''INSERT INTO sessions (user_id,session_type,difficulty,total_questions,answered_count,overall_score,technical_score,comm_score,completeness,duration_secs)
            VALUES (?,?,?,?,?,?,?,?,?,?)''',
            (user_id, result.get('type'), result.get('difficulty'), result.get('totalQuestions'),
             result.get('answeredCount'), result.get('overallScore'), result.get('technical'),
             result.get('communication'), result.get('completeness'), result.get('duration')))
        sid = cur.lastrowid
        for resp in result.get('responses', []):
            fb = resp.get('feedback', {})
            conn.execute('''INSERT INTO responses (session_id,user_id,question_text,answer_text,overall_score,technical_score,comm_score,completeness,feedback_text,improvements)
                VALUES (?,?,?,?,?,?,?,?,?,?)''',
                (sid, user_id, resp.get('question'), resp.get('answer'),
                 fb.get('overallScore'), fb.get('technical'), fb.get('communication'),
                 fb.get('completeness'), fb.get('summary'), json.dumps(fb.get('improvements', []))))
        conn.commit()
        return jsonify({'success': True, 'sessionId': sid})
    except Exception as e:
        conn.rollback(); return jsonify({'error': str(e)}), 500
    finally: conn.close()

@app.route('/api/user/<int:user_id>/history')
def get_history(user_id):
    conn = get_db()
    sessions = conn.execute('SELECT * FROM sessions WHERE user_id=? ORDER BY started_at DESC LIMIT 10', (user_id,)).fetchall()
    conn.close()
    return jsonify([dict(s) for s in sessions])

@app.route('/api/feedback', methods=['POST'])
def get_feedback():
    d = request.get_json()
    question, answer = d.get('question',''), d.get('answer','')
    api_key = d.get('apiKey') or os.environ.get('ANTHROPIC_API_KEY','')
    if not api_key: return jsonify({'error': 'API key required'}), 400

    system = 'Return ONLY a JSON object: {"overallScore":<0-100>,"technical":<0-100>,"communication":<0-100>,"completeness":<0-100>,"summary":"<feedback>","improvements":["<tip1>","<tip2>","<tip3>"]}'
    try:
        r = requests.post('https://api.anthropic.com/v1/messages',
            headers={'Content-Type':'application/json','x-api-key':api_key,'anthropic-version':'2023-06-01'},
            json={'model':'claude-haiku-4-5-20251001','max_tokens':600,'system':system,
                  'messages':[{'role':'user','content':f'Q: "{question}"\nA: "{answer}"\nReturn only JSON.'}]}, timeout=30)
        text = r.json()['content'][0]['text'].strip()
        return jsonify(json.loads(text[text.find('{'):text.rfind('}')+1]))
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/')
def index(): return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def static_files(path): return send_from_directory('../frontend', path)

if __name__ == '__main__':
    init_db()
    print("🚀 Running at http://localhost:5000")
    app.run(debug=True, port=5000)

