import React, { useState, useEffect, useCallback } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { useMessage } from '../context/MessageContext';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const DEFAULT_TEACHER_ID = 1;

// ... (getStatusIndicator and AddParentForm remain the same)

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
          className="w-full p-3 rounded-md input"
          value={name}
          onChange={e => setName(e.target.value)} 
          placeholder="Parent's full name" 
        />
        <input 
          className="w-full p-3 rounded-md input" 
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

function EditParentModal({ parent, onSave, onCancel }) {
  const [name, setName] = useState(parent.name);
  const [phone, setPhone] = useState(parent.phone);
  const [language, setLanguage] = useState(parent.language_preference || 'en');
  const [channel, setChannel] = useState(parent.preferred_channel || 'sms');
  const [status, setStatus] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name || !phone) return;
    
    setStatus('Updating...');
    try {
      await onSave({ 
        name, 
        phone, 
        language_preference: language, 
        preferred_channel: channel 
      });
      setStatus('Parent updated successfully!');
    } catch (err) {
      setStatus('Error updating parent');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h4 className="text-lg font-medium mb-4">Edit Parent</h4>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
            <input 
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full p-2 rounded-md input"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
            <input 
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              className="w-full p-2 rounded-md input"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Language Preference</label>
            <select 
              value={language}
              onChange={e => setLanguage(e.target.value)}
              className="w-full p-2 rounded-md input"
            >
              <option value="en">English</option>
              <option value="sw">Swahili</option>
              <option value="fr">French</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Channel</label>
            <select 
              value={channel}
              onChange={e => setChannel(e.target.value)}
              className="w-full p-2 rounded-md input"
            >
              <option value="sms">SMS</option>
              <option value="voice">Voice Call</option>
            </select>
          </div>
          
          <div className="flex items-center justify-between">
            <button 
              type="button" 
              onClick={onCancel}
              className="text-sm text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md"
            >
              Update Parent
            </button>
          </div>
          
          {status && (
            <div className="text-sm text-slate-600 mt-2">{status}</div>
          )}
        </form>
      </div>
    </div>
  );
}

export default function ParentManager() {
  const [parents, setParents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [assigningParent, setAssigningParent] = useState(null);
  const [editingParent, setEditingParent] = useState(null);
  const { openMessageModal } = useMessage();

  // Fetch initial data
  useEffect(() => {
    fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/parents`).then(r => r.json()).then(setParents).catch(() => setParents([]));
    fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/classes`).then(r => r.json()).then(setClasses).catch(() => setClasses([]));
  }, []);

  const handleParentAdded = (newParent) => setParents(p => [newParent, ...p]);

  async function assignToClass(classId) {
    if (!assigningParent) return;
    try {
      await fetch(`${API_BASE}/api/classes/${classId}/parents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parent_id: assigningParent.id })
      });
      // Note: This doesn't update the parent's class list in the UI automatically. A more robust solution would refetch or update the state.
      setAssigningParent(null);
    } catch (err) {
      console.error('Failed to assign parent');
    }
  }

  async function updateParent(updatedData) {
    if (!editingParent) return;
    try {
      const res = await fetch(`${API_BASE}/api/parents/${editingParent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      
      if (!res.ok) throw new Error('Failed to update parent');
      
      const updatedParent = await res.json();
      setParents(prev => prev.map(p => p.id === updatedParent.id ? updatedParent : p));
      setEditingParent(null);
    } catch (err) {
      console.error('Failed to update parent:', err);
    }
  }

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
                  <div className="flex items-center gap-2 mt-1">
                    {p.classes && p.classes.map(c => (
                      <span key={c} className="text-xs bg-slate-200 text-slate-700 px-2 py-1 rounded-full">{c}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => openMessageModal(`parent_${p.id}`)} className="text-sm text-blue-600 hover:underline">Send Message</button>
                <button onClick={() => setAssigningParent(p)} className="text-sm text-blue-600 hover:underline">Assign to Class</button>
                <button onClick={() => setEditingParent(p)} className="text-sm text-blue-600 hover:underline">Edit</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {assigningParent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h4 className="text-lg font-medium mb-4">Assign {assigningParent.name} to a class</h4>
            <ul className="space-y-2">
              {classes.map(c => (
                <li key={c.id}>
                  <button onClick={() => assignToClass(c.id)} className="w-full text-left p-2 hover:bg-slate-100 rounded-md">{c.name}</button>
                </li>
              ))}
            </ul>
            <button onClick={() => setAssigningParent(null)} className="mt-4 text-sm text-slate-600">Cancel</button>
          </div>
        </div>
      )}

      {editingParent && (
        <EditParentModal 
          parent={editingParent} 
          onSave={updateParent} 
          onCancel={() => setEditingParent(null)} 
        />
      )}
    </div>
  );
}