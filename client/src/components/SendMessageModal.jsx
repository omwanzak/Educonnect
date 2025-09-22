import React, { useState, useEffect } from 'react';
import { useMessage } from '../context/MessageContext';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const DEFAULT_TEACHER_ID = 1;

export default function SendMessageModal({ onClose }) {
  const { isModalOpen, initialTarget } = useMessage();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [classes, setClasses] = useState([]);
  const [parents, setParents] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [target, setTarget] = useState('all');
  const [messageType, setMessageType] = useState('sms');

  useEffect(() => {
    if (isModalOpen) {
      fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/classes`).then(r => r.json()).then(setClasses);
      fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/parents`).then(r => r.json()).then(setParents);
      fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/templates`).then(r => r.json()).then(setTemplates);
      if (initialTarget) {
        setTarget(initialTarget);
      }
    }
  }, [isModalOpen, initialTarget]);

  async function sendMessage(e) {
    e.preventDefault();
    setStatus('Sending...');
    let payload = { teacher_id: DEFAULT_TEACHER_ID, content: message };
    if (target.startsWith('class_')) {
      payload.class_id = target.split('_')[1];
    } else if (target.startsWith('parent_')) {
      payload.parent_id = target.split('_')[1];
    } else {
      return setStatus('Please select a valid recipient.');
    }

    const endpoint = messageType === 'voice' ? '/api/messages/send-voice' : '/api/messages/send';

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Send failed');
      setStatus(`${messageType === 'voice' ? 'Voice' : 'Message'} sent successfully!`);
      setTimeout(() => onClose(), 1000);
    } catch {
      setStatus('Error sending message');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  if (!isModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-slate-900">Send New Message</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800">&times;</button>
        </div>
        <form onSubmit={sendMessage} className="space-y-4">
          {/* ... (form content from SendMessageForm) ... */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Recipient</label>
            <select value={target} onChange={e => setTarget(e.target.value)} className="w-full p-2 rounded-md input">
              <option disabled value="all">Select a target</option>
              <optgroup label="Classes">
                {classes.map(c => <option key={c.id} value={`class_${c.id}`}>{c.name}</option>)}
              </optgroup>
              <optgroup label="Individual Parents">
                {parents.map(p => <option key={p.id} value={`parent_${p.id}`}>{p.name}</option>)}
              </optgroup>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Template</label>
            <select onChange={e => setMessage(e.target.value)} className="w-full p-2 rounded-md input">
              <option value="">No template</option>
              {templates.map(t => <option key={t.id} value={t.content}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Message Type</label>
            <select 
              value={messageType} 
              onChange={e => setMessageType(e.target.value)} 
              className="w-full p-2 rounded-md input"
            >
              <option value="sms">SMS Text Message</option>
              <option value="voice">Voice Call</option>
            </select>
          </div>
        </div>
        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          className="w-full p-3 rounded-md input"
          rows={5}
          placeholder="Type your message..."
        />
        <div className="flex items-center justify-between">
          <button type="submit" className="primary-button font-medium py-2 px-4 rounded-md">
            {messageType === 'voice' ? 'Make Voice Call' : 'Send Message'}
          </button>
          {status && <div className="text-sm text-slate-600">{status}</div>}
        </div>
        </form>
      </div>
    </div>
  );
}
