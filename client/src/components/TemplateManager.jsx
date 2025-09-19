import React, { useState, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const DEFAULT_TEACHER_ID = 1;

export default function TemplateManager() {
  const [templates, setTemplates] = useState([]);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/templates`)
      .then(r => r.json())
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, []);

  async function saveTemplate(e) {
    e.preventDefault();
    if (!name || !content) return;
    setStatus('Saving...');

    const url = editingTemplate ? `${API_BASE}/api/templates/${editingTemplate.id}` : `${API_BASE}/api/templates`;
    const method = editingTemplate ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, content, teacher_id: DEFAULT_TEACHER_ID })
      });
      if (!res.ok) throw new Error('Failed to save');
      const saved = await res.json();

      if (editingTemplate) {
        setTemplates(t => t.map(tmp => tmp.id === saved.id ? saved : tmp));
      } else {
        setTemplates(t => [saved, ...t]);
      }
      resetForm();
      setStatus('Saved!');
    } catch (err) {
      setStatus('Error saving');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  async function deleteTemplate(id) {
    if (!window.confirm('Are you sure you want to delete this template?')) return;
    try {
      await fetch(`${API_BASE}/api/templates/${id}`, { method: 'DELETE' });
      setTemplates(t => t.filter(tmp => tmp.id !== id));
    } catch (err) {
      alert('Failed to delete template');
    }
  }

  function editTemplate(template) {
    setEditingTemplate(template);
    setName(template.name);
    setContent(template.content);
  }

  function resetForm() {
    setEditingTemplate(null);
    setName('');
    setContent('');
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-medium text-slate-900 mb-4">{editingTemplate ? 'Edit Template' : 'Create New Template'}</h3>
        <form onSubmit={saveTemplate} className="space-y-4">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Template Name (e.g., Homework Reminder)" className="w-full p-2 rounded-md input" />
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Template content... Use {variable} for placeholders." className="w-full p-2 rounded-md input" rows={6}></textarea>
          <div className="flex items-center gap-4">
            <button type="submit" className="primary-button font-medium py-2 px-4 rounded-md">{editingTemplate ? 'Save Changes' : 'Create Template'}</button>
            {editingTemplate && <button type="button" onClick={resetForm} className="text-sm text-slate-600">Cancel Edit</button>}
          </div>
          {status && <p className="text-sm text-slate-500">{status}</p>}
        </form>
      </div>
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-medium text-slate-900 mb-4">Your Templates</h3>
        <ul className="space-y-3">
          {templates.map(t => (
            <li key={t.id} className="border-b border-slate-100 pb-2">
              <p className="font-medium text-slate-800">{t.name}</p>
              <p className="text-sm text-slate-600 truncate">{t.content}</p>
              <div className="flex items-center gap-3 mt-2">
                <button onClick={() => editTemplate(t)} className="text-sm text-blue-600">Edit</button>
                <button onClick={() => deleteTemplate(t.id)} className="text-sm text-red-600">Delete</button>
              </div>
            </li>
          ))}
          {templates.length === 0 && <p className="text-sm text-slate-500">No templates created yet.</p>}
        </ul>
      </div>
    </div>
  );
}
