from flask import Flask, request, jsonify, render_template_string
from flask_cors import CORS
import sqlite3
from datetime import datetime

app = Flask(__name__)
CORS(app)

# ---------- 数据库初始化 ----------
def init_db():
    conn = sqlite3.connect('messages.db')
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nickname TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    # 如果表为空，插入 4 条默认留言
    c.execute('SELECT COUNT(*) FROM messages')
    if c.fetchone()[0] == 0:
        default_messages = [
            ('星空守望者', '每一次抬头，星辰都在为你闪耀。'),
            ('代码小精灵', 'Hello World！这是来自数字宇宙的第一声问候。'),
            ('时光旅人', '珍惜当下，每一秒都是回不去的曾经。'),
            ('小萌新', '愿这里成为校园最温暖的角落～')
        ]
        for nick, content in default_messages:
            c.execute('INSERT INTO messages (nickname, content) VALUES (?, ?)', (nick, content))
        conn.commit()
    conn.close()

# ---------- API 路由 ----------
@app.route('/api/messages', methods=['GET'])
def get_messages():
    conn = sqlite3.connect('messages.db')
    c = conn.cursor()
    c.execute('SELECT id, nickname, content, created_at FROM messages ORDER BY created_at DESC')
    rows = c.fetchall()
    conn.close()
    messages = []
    for row in rows:
        messages.append({
            'id': row[0],
            'nickname': row[1],
            'content': row[2],
            'created_at': row[3]
        })
    return jsonify(messages)

@app.route('/api/messages', methods=['POST'])
def add_message():
    data = request.get_json()
    nickname = data.get('nickname', '匿名')
    content = data.get('content', '')
    if not content.strip():
        return jsonify({'error': '内容不能为空'}), 400
    conn = sqlite3.connect('messages.db')
    c = conn.cursor()
    c.execute('INSERT INTO messages (nickname, content) VALUES (?, ?)', (nickname, content))
    conn.commit()
    message_id = c.lastrowid
    conn.close()
    return jsonify({
        'id': message_id,
        'nickname': nickname,
        'content': content,
        'created_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    }), 201

@app.route('/api/messages/<int:message_id>', methods=['DELETE'])
def delete_message(message_id):
    conn = sqlite3.connect('messages.db')
    c = conn.cursor()
    c.execute('DELETE FROM messages WHERE id = ?', (message_id,))
    conn.commit()
    affected = c.rowcount
    conn.close()
    if affected == 0:
        return jsonify({'error': '留言不存在'}), 404
    return jsonify({'message': '删除成功'}), 200

# ---------- 管理页面 ----------
admin_template = '''
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <title>📋 留言管理后台</title>
    <style>
        body { font-family: 'Microsoft YaHei', sans-serif; background: #0a0a1a; color: #e0e0f0; padding: 20px; }
        h1 { color: #c0d0ff; text-align: center; }
        table { width: 90%; margin: 20px auto; border-collapse: collapse; background: rgba(15,15,40,0.6); border-radius: 10px; overflow: hidden; }
        th, td { padding: 12px; border-bottom: 1px solid rgba(255,255,255,0.1); }
        th { background: rgba(60,120,220,0.3); color: #fff; }
        .del-btn { background: #ff4466; border: none; color: white; padding: 4px 12px; border-radius: 5px; cursor: pointer; }
        .del-btn:hover { background: #ff6688; }
    </style>
</head>
<body>
    <h1>✨ 星空留言板 · 数据库管理</h1>
    <table>
        <tr><th>ID</th><th>昵称</th><th>内容</th><th>时间</th><th>操作</th></tr>
        {% for msg in messages %}
        <tr>
            <td>{{ msg.id }}</td>
            <td>{{ msg.nickname }}</td>
            <td>{{ msg.content }}</td>
            <td>{{ msg.created_at }}</td>
            <td><button class="del-btn" onclick="del({{ msg.id }})">删除</button></td>
        </tr>
        {% endfor %}
    </table>
    <script>
        async function del(id) {
            if (confirm('确定要删除这条留言吗？')) {
                await fetch('/api/messages/' + id, { method: 'DELETE' });
                location.reload();
            }
        }
    </script>
</body>
</html>
'''

@app.route('/admin')
def admin_panel():
    conn = sqlite3.connect('messages.db')
    c = conn.cursor()
    c.execute('SELECT id, nickname, content, created_at FROM messages ORDER BY id DESC')
    rows = c.fetchall()
    conn.close()
    messages = []
    for row in rows:
        messages.append({
            'id': row[0],
            'nickname': row[1],
            'content': row[2],
            'created_at': row[3]
        })
    return render_template_string(admin_template, messages=messages)

# ---------- 启动 ----------
if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)