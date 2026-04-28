import sqlite3
import os
from flask import Flask, request, jsonify, render_template, redirect

app = Flask(__name__)
DB_PATH = 'data/links.db'

def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS links (
            id INTEGER PRIMARY KEY,
            original_url TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/links', methods=['GET'])
def get_links():
    conn = get_db()
    cursor = conn.execute('SELECT id, original_url FROM links ORDER BY id')
    links = [{'id': row['id'], 'original_url': row['original_url']} for row in cursor.fetchall()]
    conn.close()
    return jsonify(links)

@app.route('/api/links', methods=['POST'])
def create_link():
    data = request.get_json()
    original_url = data.get('url')
    if not original_url:
        return jsonify({'error': 'URL is required'}), 400

    conn = get_db()
    cursor = conn.execute('SELECT id FROM links ORDER BY id')
    ids = [row['id'] for row in cursor.fetchall()]
    
    next_id = 1
    for i in ids:
        if i == next_id:
            next_id += 1
        else:
            break
            
    cursor.execute('INSERT INTO links (id, original_url) VALUES (?, ?)', (next_id, original_url))
    conn.commit()
    conn.close()
    
    return jsonify({'id': next_id, 'original_url': original_url}), 201

@app.route('/api/links/<int:link_id>', methods=['PUT'])
def update_link(link_id):
    data = request.get_json()
    new_url = data.get('url')
    if not new_url:
        return jsonify({'error': 'URL is required'}), 400
        
    conn = get_db()
    cursor = conn.execute('UPDATE links SET original_url = ? WHERE id = ?', (new_url, link_id))
    conn.commit()
    rows_affected = cursor.rowcount
    conn.close()
    
    if rows_affected == 0:
        return jsonify({'error': 'Link not found'}), 404
        
    return jsonify({'message': 'Link updated successfully'})

@app.route('/api/links/<int:link_id>', methods=['DELETE'])
def delete_link(link_id):
    conn = get_db()
    cursor = conn.execute('DELETE FROM links WHERE id = ?', (link_id,))
    conn.commit()
    rows_affected = cursor.rowcount
    conn.close()
    
    if rows_affected == 0:
        return jsonify({'error': 'Link not found'}), 404
        
    return jsonify({'message': 'Link deleted successfully'})

@app.route('/<int:link_id>')
def redirect_link(link_id):
    conn = get_db()
    cursor = conn.execute('SELECT original_url FROM links WHERE id = ?', (link_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return redirect(row['original_url'])
    else:
        return "Link not found", 404

if __name__ == '__main__':
    init_db()
    app.run(debug=True, host='0.0.0.0', port=5000)
else:
    init_db()
