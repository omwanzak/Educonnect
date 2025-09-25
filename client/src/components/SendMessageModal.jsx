import React, { useState, useEffect } from 'react';
import { useMessage } from '../context/MessageContext';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const DEFAULT_TEACHER_ID = 1;

export default function SendMessageModal({ onClose }) {
  const { isModalOpen, initialTarget } = useMessage();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [templates, setTemplates] = useState([]);
  const [target, setTarget] = useState('');
  const [messageType, setMessageType] = useState('sms');
  const [recipientPreview, setRecipientPreview] = useState(null);
  const [parentsByClass, setParentsByClass] = useState([]);
  const [parents, setParents] = useState([]);

  useEffect(() => {
    if (isModalOpen) {
      fetchTemplates();
      fetchParentsByClass();
      if (initialTarget) {
        setTarget(initialTarget);
      }
    }
  }, [isModalOpen, initialTarget]);

  useEffect(() => {
    updateRecipientPreview();
  }, [target]);

  const fetchTemplates = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/templates`);
      if (response.ok) {
        const data = await response.json();
        setTemplates(data);
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    }
  };

  const fetchParentsByClass = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/parents-by-class`);
      if (response.ok) {
        const data = await response.json();
        console.log('Parents by class data:', data);
        setParentsByClass(data.classes || []);
        
        // Flatten all parents for the total count
        const allParents = data.classes ? data.classes.reduce((acc, classGroup) => {
          return acc.concat(classGroup.parents || []);
        }, []) : [];
        setParents(allParents);
      }
    } catch (error) {
      console.error('Failed to fetch parents by class:', error);
    }
  };

  const updateRecipientPreview = async () => {
    if (!target) {
      setRecipientPreview(null);
      return;
    }

    let payload = { teacher_id: DEFAULT_TEACHER_ID };

    if (target === 'all') {
      payload.send_to_all = true;
    } else if (target.startsWith('class_all_')) {
      payload.class_id = parseInt(target.split('_')[2]);
    } else if (target.startsWith('parent_')) {
      payload.parent_id = parseInt(target.split('_')[1]);
    }

    try {
      const response = await fetch(`${API_BASE}/api/messages/recipient-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const preview = await response.json();
        setRecipientPreview(preview);
      }
    } catch (error) {
      console.error('Failed to fetch recipient preview:', error);
    }
  };

  async function sendMessage(e) {
    e.preventDefault();
    setStatus('Sending...');
    
    let payload = { teacher_id: DEFAULT_TEACHER_ID, content: message };
    
    if (target === 'all') {
      payload.send_to_all = true;
    } else if (target.startsWith('class_all_')) {
      payload.class_id = parseInt(target.split('_')[2]);
    } else if (target.startsWith('parent_')) {
      payload.parent_id = parseInt(target.split('_')[1]);
    } else {
      return setStatus('Please select a valid recipient.');
    }

    console.log('Sending message with payload:', payload);
    const endpoint = messageType === 'voice' ? '/api/messages/send-voice' : '/api/messages/send';

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Send failed');
      }
      
      const result = await res.json();
      console.log('Send result:', result);
      
      const recipientCount = result.sent_count || result.recipients || 1;
      const targetInfo = result.target_description || `${recipientCount} recipient(s)`;
      
      setStatus(`${messageType === 'voice' ? 'Voice call' : 'Message'} sent to ${targetInfo}!`);
      
      // Clear form and close modal
      setMessage('');
      setTarget('');
      setTimeout(() => onClose(), 1500);
    } catch (error) {
      console.error('Send error:', error);
      setStatus(`Error: ${error.message}`);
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
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800 text-2xl">&times;</button>
        </div>
        
        <form onSubmit={sendMessage} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Recipient</label>
              <select 
                value={target} 
                onChange={e => setTarget(e.target.value)} 
                className="w-full p-2 rounded-md border border-slate-300 focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select recipient...</option>
                <option value="all">📢 All Parents ({parents.length} parents)</option>
                
                {parentsByClass.map(classGroup => (
                  <optgroup key={classGroup.id} label={`📚 ${classGroup.name}`}>
                    <option value={`class_all_${classGroup.id}`}>
                      📱 All Parents in {classGroup.name} ({classGroup.parents ? classGroup.parents.length : 0} parents)
                    </option>
                    {classGroup.parents && classGroup.parents.map(parent => (
                      <option key={parent.id} value={`parent_${parent.id}`}>
                        👤 {parent.name} ({parent.phone})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Template</label>
              <select 
                onChange={e => setMessage(e.target.value)} 
                className="w-full p-2 rounded-md border border-slate-300 focus:ring-2 focus:ring-blue-500"
              >
                <option value="">No template</option>
                {templates.map(t => (
                  <option key={t.id} value={t.content}>{t.name}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Message Type</label>
              <select 
                value={messageType} 
                onChange={e => setMessageType(e.target.value)} 
                className="w-full p-2 rounded-md border border-slate-300 focus:ring-2 focus:ring-blue-500"
              >
                <option value="sms">💬 SMS Text Message</option>
                <option value="voice">📞 Voice Call</option>
              </select>
            </div>
          </div>

          {recipientPreview && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
              <p className="text-sm text-blue-800">
                <strong>Recipients:</strong> {recipientPreview.count} parent(s) • 
                <strong> Estimated Cost:</strong> KES {recipientPreview.estimated_cost}
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="w-full p-3 rounded-md border border-slate-300 focus:ring-2 focus:ring-blue-500"
              rows={5}
              placeholder="Type your message here..."
              required
            />
            <p className="text-xs text-slate-500 mt-1">
              {message.length}/160 characters {message.length > 160 && '(Additional SMS charges apply)'}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <button 
              type="submit" 
              disabled={!target || !message.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-medium py-2 px-6 rounded-md transition-colors"
            >
              {messageType === 'voice' ? '📞 Make Voice Call' : '💬 Send Message'}
            </button>
            {status && (
              <div className={`text-sm font-medium ${
                status.includes('Error') ? 'text-red-600' : 
                status.includes('sent') ? 'text-green-600' : 'text-blue-600'
              }`}>
                {status}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
