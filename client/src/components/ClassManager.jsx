import React, { useState, useEffect } from 'react';
import { useMessage } from '../context/MessageContext';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const DEFAULT_TEACHER_ID = 1;

export default function ClassManager() {
  const { openMessageModal } = useMessage();
  const [classes, setClasses] = useState([]);
  const [className, setClassName] = useState('');
  const [editingClass, setEditingClass] = useState(null); // State for modal
  const [status, setStatus] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/classes`)
      .then(r => r.json())
      .then(setClasses)
      .catch(() => setClasses([]));
  }, []);

  async function createClass(e) {
    e.preventDefault();
    if (!className) return;
    setStatus('Creating class...');
    try {
      const res = await fetch(`${API_BASE}/api/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: className, teacher_id: DEFAULT_TEACHER_ID })
      });
      if (!res.ok) throw new Error('Failed to create class');
      const newClass = await res.json();
      setClasses(c => [newClass, ...c]);
      setClassName('');
      setStatus('Class created!');
    } catch (err) {
      setStatus('Error creating class');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  async function handleUpdateClass(e) {
    e.preventDefault();
    if (!editingClass || !editingClass.name) return;
    try {
      const res = await fetch(`${API_BASE}/api/classes/${editingClass.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingClass.name })
      });
      if (!res.ok) throw new Error('Update failed');
      const updated = await res.json();
      setClasses(c => c.map(cls => cls.id === updated.id ? updated : cls));
      setEditingClass(null);
    } catch (err) {
      alert('Failed to update class');
    }
  }

  async function handleDeleteClass(id) {
    if (!window.confirm('Are you sure? This will also unassign all parents from this class.')) return;
    try {
      await fetch(`${API_BASE}/api/classes/${id}`, { method: 'DELETE' });
      setClasses(c => c.filter(cls => cls.id !== id));
    } catch (err) {
      alert('Failed to delete class');
    }
  }

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-medium text-slate-900 mb-4">Manage Classes</h3>
        <form onSubmit={createClass} className="mb-4 flex items-center gap-2">
          <input 
            value={className} 
            onChange={e => setClassName(e.target.value)} 
            className="flex-grow p-2 rounded-md input" 
            placeholder="New class name, e.g., Grade 5 Math"
          />
          <button type="submit" className="bg-blue-900 hover:bg-blue-800 text-white font-medium py-2 px-4 rounded-md">Create</button>
        </form>
        {status && <p className="text-sm text-slate-500 mb-4">{status}</p>}
        <h4 className="font-medium text-slate-800 mb-2">Existing Classes</h4>
        <ul className="space-y-2">
          {classes.map(c => (
            <li key={c.id} className="flex items-center justify-between p-2 border-b border-slate-100">
              <span>{c.name}</span>
              <div className="flex items-center gap-3">
                <button onClick={() => openMessageModal(`class_${c.id}`)} className="text-sm text-blue-600 hover:underline">Send Message</button>
                <button onClick={() => setEditingClass(c)} className="text-sm text-blue-600 hover:underline">Edit</button>
                <button onClick={() => handleDeleteClass(c.id)} className="text-sm text-red-600 hover:underline">Delete</button>
              </div>
            </li>
          ))}
          {classes.length === 0 && <p className="text-sm text-slate-500">No classes yet.</p>}
        </ul>
      </div>

      {editingClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
          <form onSubmit={handleUpdateClass} className="bg-white rounded-lg p-6 w-full max-w-md space-y-4">
            <h4 className="text-lg font-medium">Edit Class Name</h4>
            <input 
              value={editingClass.name} 
              onChange={e => setEditingClass({ ...editingClass, name: e.target.value })} 
              className="w-full p-2 rounded-md input"
            />
            <div className="flex justify-end items-center gap-4">
              <button type="button" onClick={() => setEditingClass(null)} className="text-sm text-slate-600">Cancel</button>
              <button type="submit" className="primary-button font-medium py-2 px-4 rounded-md">Save Changes</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
