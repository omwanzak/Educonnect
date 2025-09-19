import React, { useState, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const DEFAULT_TEACHER_ID = 1;

export default function ParentSimulator() {
  const [parents, setParents] = useState([]);
  const [selectedParent, setSelectedParent] = useState(null);
  const [parentMessages, setParentMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/parents`)
      .then(r => r.json())
      .then(p => {
        setParents(p);
        if (p.length > 0) setSelectedParent(p[0]);
      })
      .catch(() => setParents([]));
  }, []);

  useEffect(() => {
    if (selectedParent) {
      fetch(`${API_BASE}/api/parents/${selectedParent.id}/messages`)
        .then(r => r.json())
        .then(messages => {
          setParentMessages(messages);
          if (messages.length > 0) setSelectedMessage(messages[0]);
        })
        .catch(() => setParentMessages([]));
    }
  }, [selectedParent]);

  async function sendReply(e) {
    e.preventDefault();
    if (!selectedParent || !replyText || !selectedMessage) return;
    setStatus('Simulating reply...');
    try {
      const res = await fetch(`${API_BASE}/api/messages/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: selectedParent.phone, text: replyText })
      });
      if (!res.ok) throw new Error('Simulation failed');
      setReplyText('');
      setStatus(`Replied to message #${selectedMessage.id} as ${selectedParent.name}`);
    } catch (err) {
      setStatus('Error in simulation');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  async function simulateMessageReceived() {
    if (!selectedMessage || !selectedParent) return;
    setStatus('Simulating message delivery...');
    try {
      const res = await fetch(`${API_BASE}/api/messages/delivery-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: selectedMessage.at_message_id || `sim_${Date.now()}`,
          status: 'Success'
        })
      });
      if (!res.ok) throw new Error('Delivery simulation failed');
      setStatus(`Message #${selectedMessage.id} marked as delivered to ${selectedParent.name}`);
      // Refresh messages to show updated status
      fetch(`${API_BASE}/api/parents/${selectedParent.id}/messages`)
        .then(r => r.json())
        .then(setParentMessages)
        .catch(() => setParentMessages([]));
    } catch (err) {
      setStatus('Error in delivery simulation');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  async function sendUssd(ussdText) {
    if (!selectedParent) return;
    setStatus(`Simulating USSD (${ussdText})...`);
    try {
      const res = await fetch(`${API_BASE}/api/ussd/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: selectedParent.phone, text: ussdText })
      });
      if (!res.ok) throw new Error('USSD sim failed');
      setStatus(`USSD from ${selectedParent.name} sent`);
    } catch (err) {
      setStatus('Error in USSD sim');
    } finally {
      setTimeout(() => setStatus(''), 3000);
    }
  }

  function formatDate(dateString) {
    return new Date(dateString).toLocaleString();
  }

  return (
    <div className="bg-slate-800 text-white rounded-lg shadow-lg border border-slate-700 p-6">
      <h3 className="text-lg font-medium text-white mb-4">Parent Simulator (for Demo)</h3>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <label className="block text-sm font-medium text-slate-400 mb-2">Select Parent to Simulate</label>
          <select
            onChange={e => setSelectedParent(parents.find(p => p.id === parseInt(e.target.value)))}
            className="w-full p-2 bg-slate-700 border-slate-600 rounded-md text-white focus:ring-blue-500 focus:border-blue-500"
          >
            {parents.map(p => <option key={p.id} value={p.id}>{p.name} - {p.phone}</option>)}
          </select>
          
          {selectedParent && parentMessages.length > 0 && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-400 mb-2">Select Message</label>
              <select
                onChange={e => setSelectedMessage(parentMessages.find(m => m.id === parseInt(e.target.value)))}
                className="w-full p-2 bg-slate-700 border-slate-600 rounded-md text-white focus:ring-blue-500 focus:border-blue-500"
              >
                {parentMessages.map(m => (
                  <option key={m.id} value={m.id}>
                    #{m.id} - {m.content.substring(0, 30)}{m.content.length > 30 ? '...' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedParent && selectedMessage && (
            <div className="mt-4 space-y-3">
              <div>
                <h4 className="font-medium mb-2">Message Actions</h4>
                <div className="space-y-2">
                  <button 
                    onClick={simulateMessageReceived}
                    className="w-full bg-green-600 hover:bg-green-500 text-white font-medium py-2 px-4 rounded-md"
                  >
                    Mark as Received
                  </button>
                  <button 
                    onClick={() => sendUssd('1')}
                    className="w-full bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-md"
                  >
                    Dial *123*1# (Acknowledge)
                  </button>
                  <button 
                    onClick={() => sendUssd('2')}
                    className="w-full bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-md"
                  >
                    Dial *123*2# (Help)
                  </button>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">Simulate SMS Reply</h4>
                <form onSubmit={sendReply} className="flex items-center gap-2">
                  <input 
                    value={replyText} 
                    onChange={e => setReplyText(e.target.value)} 
                    className="flex-grow p-2 bg-slate-700 border-slate-600 rounded-md text-white" 
                    placeholder="Type reply..." 
                  />
                  <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded-md">Send</button>
                </form>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">Messages for {selectedParent?.name}</h4>
              <div className="h-64 bg-slate-900 rounded-md p-3 text-sm text-slate-300 font-mono overflow-y-auto">
                {parentMessages.length === 0 ? (
                  <div className="text-slate-500 italic">No messages found for this parent</div>
                ) : (
                  parentMessages.map(message => (
                    <div key={message.id} className={`mb-3 p-2 rounded ${selectedMessage?.id === message.id ? 'bg-slate-700' : 'bg-slate-800'}`}>
                      <div className="font-bold">Message #{message.id}</div>
                      <div className="text-xs text-slate-400">{formatDate(message.sent_at)}</div>
                      <div className="mt-1">{message.content}</div>
                      <div className="text-xs mt-1">
                        Status: <span className={`${message.delivery_status === 'Success' ? 'text-green-400' : 'text-red-400'}`}>
                          {message.delivery_status || 'Pending'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">Simulation Status</h4>
              <div className="h-32 bg-slate-900 rounded-md p-3 text-sm text-slate-300 font-mono">
                {status || 'Ready to simulate...'}
              </div>
              
              {selectedMessage && (
                <div className="mt-4 bg-slate-900 rounded-md p-3 text-sm">
                  <div className="font-medium mb-2">Selected Message:</div>
                  <div className="text-slate-300">#{selectedMessage.id}</div>
                  <div className="text-xs text-slate-400">{formatDate(selectedMessage.sent_at)}</div>
                  <div className="mt-1 text-slate-300">{selectedMessage.content}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
