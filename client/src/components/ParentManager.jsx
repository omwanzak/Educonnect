import React, { useState, useEffect, useCallback } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5008';
const DEFAULT_TEACHER_ID = 1;

function getStatusIndicator(status) {
  if (!status) return null;
  const s = status.toLowerCase();
  let color = 'bg-slate-400';
  if (s === 'sent') color = 'bg-blue-500';
  if (s === 'delivered') color = 'bg-emerald-500';
  if (s === 'failed') color = 'bg-red-500';
  return <span className={`w-3 h-3 ${color} rounded-full`} title={`Last message: ${status}`}></span>;
}

function AddParentForm({ onParentAdded }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');

  async function addParent(e) {
    e.preventDefault();
    if (!name || !phone) return;
    setStatus('Adding parent...');
    try {
      const res = await fetch(`${API_BASE}/api/parents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, teacher_id: DEFAULT_TEACHER_ID })
      });
      if (!res.ok) throw new Error('Failed to add parent');
      const saved = await res.json();
      onParentAdded(saved);
      setName('');
      setPhone('');
      setStatus('Parent added successfully!');
    } catch (err) {
      setStatus('Error adding parent');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-medium text-slate-900 mb-4">Add New Parent</h3>
      <form onSubmit={addParent} className="space-y-4">
        <input 
          className="w-full p-3 border-slate-300 rounded-md focus:border-blue-500 focus:ring-blue-500" 
          value={name} 
          onChange={e => setName(e.target.value)} 
          placeholder="Parent's full name" 
        />
        <input 
          className="w-full p-3 border-slate-300 rounded-md focus:border-blue-500 focus:ring-blue-500" 
          value={phone} 
          onChange={e => setPhone(e.target.value)} 
          placeholder="Phone, e.g., +254712345678" 
        />
        <div className="flex items-center justify-between">
          <button className="bg-white border border-blue-900 text-blue-900 hover:bg-blue-50 font-medium py-2 px-4 rounded-md transition-colors" type="submit">
            Add Parent
          </button>
          {status && <div className="text-sm text-slate-500">{status}</div>}
        </div>
      </form>
    </div>
  );
}

export default function ParentManager() {
  const [parents, setParents] = useState([]);

  const handleMessage = useCallback((event) => {
    if (event.type === 'delivery_status_update') {
      setParents(prev => prev.map(p => 
        p.id === event.payload.parent_id 
          ? { ...p, last_message_status: event.payload.status } 
          : p
      ));
    }
  }, []);

  useWebSocket(handleMessage);

  useEffect(() => {
    fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/parents`)
      .then(r => r.json())
      .then(setParents)
      .catch(() => setParents([]));
  }, []);

  const handleParentAdded = (newParent) => {
    setParents(p => [newParent, ...p]);
  };

  return (
    <div className="space-y-6">
      <AddParentForm onParentAdded={handleParentAdded} />
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-medium text-slate-900 mb-4">All Parents ({parents.length})</h3>
        <ul className="space-y-3">
          {parents.map(p => (
            <li key={p.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-3">
                {getStatusIndicator(p.last_message_status)}
                <div>
                  <div className="font-medium text-slate-800">{p.name}</div>
                  <div className="text-sm text-slate-500">{p.phone}</div>
                </div>
              </div>
              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-full">{p.preferred_channel}</span>
            </li>
          ))}
          {parents.length === 0 && <div className="text-center text-slate-500 py-4">No parents have been added yet.</div>}
        </ul>
      </div>
    </div>
  );
}
