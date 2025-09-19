import React, { useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5008';
const DEFAULT_TEACHER_ID = 1;

export default function SendMessageForm() {
  const [message, setMessage] = useState('Hello from EduFam! Your child has a new report.');
  const [status, setStatus] = useState('');

  async function sendMessage(e) {
    e.preventDefault();
    setStatus('Sending message...');
    try {
      const res = await fetch(`${API_BASE}/api/messages/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teacher_id: DEFAULT_TEACHER_ID, content: message })
      });
      if (!res.ok) throw new Error('Send failed');
      setStatus('Message sent successfully!');
    } catch {
      setStatus('Error sending message');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-medium text-slate-900 mb-4">Send New Message</h3>
      <form onSubmit={sendMessage} className="space-y-4">
        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          className="w-full p-3 border-slate-300 rounded-md focus:border-blue-500 focus:ring-blue-500"
          rows={5}
          placeholder="Type your message to all parents..."
        />
        <div className="flex items-center justify-between">
          <button className="bg-blue-900 hover:bg-blue-800 text-white font-medium py-2 px-4 rounded-md transition-colors" type="submit">
            Send Broadcast
          </button>
          {status && <div className="text-sm text-slate-600">{status}</div>}
        </div>
      </form>
    </div>
  );
}
