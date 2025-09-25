import React, { useState, useEffect } from 'react';
import { useMessage } from '../context/MessageContext';
import SmartFilters from './SmartFilters';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const DEFAULT_TEACHER_ID = 1;

export default function EnhancedSendMessageModal({ onClose }) {
  const { isModalOpen, initialTarget } = useMessage();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [classes, setClasses] = useState([]);
  const [parents, setParents] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [target, setTarget] = useState('all');
  const [messageType, setMessageType] = useState('sms');
  const [useSmartFilters, setUseSmartFilters] = useState(false);
  const [filteredParents, setFilteredParents] = useState([]);
  const [filterPreview, setFilterPreview] = useState({
    parentCount: 0,
    estimatedCost: 0,
    breakdown: {}
  });
  const [currentFilters, setCurrentFilters] = useState({});

  useEffect(() => {
    if (isModalOpen) {
      fetchData();
      if (initialTarget) {
        setTarget(initialTarget);
      }
    }
  }, [isModalOpen, initialTarget]);

  const fetchData = async () => {
    try {
      const [classesRes, parentsRes, templatesRes] = await Promise.all([
        fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/classes`),
        fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/parents`),
        fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/templates`)
      ]);

      if (classesRes.ok) setClasses(await classesRes.json());
      if (parentsRes.ok) setParents(await parentsRes.json());
      if (templatesRes.ok) setTemplates(await templatesRes.json());
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const handleFiltersChange = async (filters, preview) => {
    setCurrentFilters(filters);
    setFilterPreview(preview);

    // Fetch actual filtered parents for sending
    try {
      const response = await fetch(`${API_BASE}/api/parents/filtered`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(filters)
      });

      if (response.ok) {
        const data = await response.json();
        setFilteredParents(data.parents);
      }
    } catch (error) {
      console.error('Failed to fetch filtered parents:', error);
    }
  };

  const getRecipientCount = () => {
    if (useSmartFilters) {
      return filterPreview.parentCount;
    }
    
    if (target === 'all') {
      return parents.length;
    } else if (target.startsWith('class_')) {
      const classId = target.split('_')[1];
      const classData = classes.find(c => c.id == classId);
      return classData?.parent_count || 0;
    } else if (target.startsWith('parent_')) {
      return 1;
    }
    return 0;
  };

  const getEstimatedCost = () => {
    const count = getRecipientCount();
    const smsRate = 0.5; // KSh per SMS
    const voiceRate = 2.0; // KSh per voice call
    const rate = messageType === 'voice' ? voiceRate : smsRate;
    return (count * rate).toFixed(2);
  };

  async function sendMessage(e) {
    e.preventDefault();
    setStatus('Sending...');

    let payload = { teacher_id: DEFAULT_TEACHER_ID, content: message };

    if (useSmartFilters) {
      // Send to filtered parents
      const parentIds = filteredParents.map(p => p.id);
      if (parentIds.length === 0) {
        return setStatus('No parents match the selected filters.');
      }
      payload.parent_ids = parentIds; // We'll need to update the backend to handle this
    } else {
      // Original targeting logic
      if (target.startsWith('class_')) {
        payload.class_id = target.split('_')[1];
      } else if (target.startsWith('parent_')) {
        payload.parent_id = target.split('_')[1];
      } else if (target === 'all') {
        // Send to all parents - we'll handle this in backend
        payload.send_to_all = true;
      } else {
        return setStatus('Please select a valid recipient.');
      }
    }

    const endpoint = messageType === 'voice' ? '/api/messages/send-voice' : '/api/messages/send';

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) throw new Error('Send failed');
      
      const result = await res.json();
      setStatus(`${messageType === 'voice' ? 'Voice' : 'Message'} sent to ${result.recipients} parents successfully!`);
      setTimeout(() => onClose(), 2000);
    } catch (e) {
      setStatus('Failed to send message. Please try again.');
    }
  }

  const loadTemplate = (templateContent) => {
    setMessage(templateContent);
  };

  if (!isModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">Send Message</h2>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Message Type Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Message Type</label>
            <div className="flex space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="sms"
                  checked={messageType === 'sms'}
                  onChange={(e) => setMessageType(e.target.value)}
                  className="mr-2"
                />
                📱 SMS Message
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="voice"
                  checked={messageType === 'voice'}
                  onChange={(e) => setMessageType(e.target.value)}
                  className="mr-2"
                />
                📞 Voice Call
              </label>
            </div>
          </div>

          {/* Targeting Options */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Send To</label>
            <div className="flex space-x-4 mb-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  checked={!useSmartFilters}
                  onChange={() => setUseSmartFilters(false)}
                  className="mr-2"
                />
                Basic Targeting
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  checked={useSmartFilters}
                  onChange={() => setUseSmartFilters(true)}
                  className="mr-2"
                />
                Smart Filters
              </label>
            </div>

            {!useSmartFilters ? (
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Parents ({parents.length})</option>
                {classes.map(c => (
                  <option key={c.id} value={`class_${c.id}`}>
                    {c.name} ({c.parent_count || 0} parents)
                  </option>
                ))}
                {parents.map(p => (
                  <option key={p.id} value={`parent_${p.id}`}>
                    {p.name} ({p.phone})
                  </option>
                ))}
              </select>
            ) : (
              <SmartFilters onFiltersChange={handleFiltersChange} />
            )}
          </div>

          {/* Recipient Preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  📤 {getRecipientCount()} Recipients Selected
                </div>
                <div className="text-sm text-slate-600">
                  Estimated Cost: KSh {getEstimatedCost()} 
                  ({messageType === 'voice' ? 'Voice calls' : 'SMS messages'})
                </div>
              </div>
              {useSmartFilters && filterPreview.breakdown && (
                <div className="text-right text-sm text-slate-600">
                  {Object.entries(filterPreview.breakdown).map(([channel, count]) => (
                    <div key={channel}>
                      {channel === 'sms' ? '📱' : '📞'} {channel.toUpperCase()}: {count}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Message Templates */}
          {templates.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Quick Templates</label>
              <div className="flex flex-wrap gap-2">
                {templates.map(template => (
                  <button
                    key={template.id}
                    onClick={() => loadTemplate(template.content)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded-full hover:bg-blue-200"
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message Content */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Message Content
              <span className="text-slate-500 text-xs ml-2">
                ({message.length}/160 characters)
              </span>
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={messageType === 'voice' ? 
                "Enter the text that will be converted to speech..." : 
                "Type your message here..."
              }
              className="w-full p-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={4}
              maxLength={messageType === 'voice' ? 500 : 160}
            />
            {message.length > 160 && messageType === 'sms' && (
              <div className="text-sm text-orange-600 mt-1">
                ⚠️ Message exceeds 160 characters. This will be sent as multiple SMS (additional cost).
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-200">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            <div className="flex items-center space-x-4">
              {status && (
                <div className={`text-sm ${
                  status.includes('successfully') ? 'text-green-600' : 
                  status.includes('Failed') ? 'text-red-600' : 'text-blue-600'
                }`}>
                  {status}
                </div>
              )}
              <button
                onClick={sendMessage}
                disabled={!message.trim() || getRecipientCount() === 0}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-medium py-2 px-6 rounded-md transition-colors"
              >
                {messageType === 'voice' ? '📞 Make Voice Calls' : '📱 Send SMS'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
