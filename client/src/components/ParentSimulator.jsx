import React, { useState, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5008';
const DEFAULT_TEACHER_ID = 1;

export default function ParentSimulator() {
  const [parents, setParents] = useState([]);
  const [selectedParent, setSelectedParent] = useState(null);
  const [replyText, setReplyText] = useState('');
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

  async function sendReply(e) {
    e.preventDefault();
    if (!selectedParent || !replyText) return;
    setStatus('Simulating reply...');
    try {
      const res = await fetch(`${API_BASE}/api/messages/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: selectedParent.phone, text: replyText })
      });
      if (!res.ok) throw new Error('Simulation failed');
      setReplyText('');
      setStatus(`Replied as ${selectedParent.name}`);
    } catch (err) {
      setStatus('Error in simulation');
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

  return (
    <div className="bg-slate-800 text-white rounded-lg shadow-lg border border-slate-700 p-6">
      <h3 className="text-lg font-medium text-white mb-4">Parent Simulator (for Demo)</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-400 mb-2">Select Parent to Simulate</label>
          <select
            onChange={e => setSelectedParent(parents.find(p => p.id === parseInt(e.target.value)))}
            className="w-full p-2 bg-slate-700 border-slate-600 rounded-md text-white focus:ring-blue-500 focus:border-blue-500"
          >
            {parents.map(p => <option key={p.id} value={p.id}>{p.name} - {p.phone}</option>)}
          </select>
          {selectedParent && (
            <div className="mt-4 space-y-3">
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
              <div>
                <h4 className="font-medium mb-2">Simulate USSD Interaction</h4>
                <div className="flex items-center gap-2">
                  <button onClick={() => sendUssd('1')} className="bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-md">Dial *123*1# (Ack) </button>
                  <button onClick={() => sendUssd('2')} className="bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-md">Dial *123*2# (Help)</button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div>
          <h4 className="font-medium mb-2">Simulation Status</h4>
          <div className="h-32 bg-slate-900 rounded-md p-3 text-sm text-slate-300 font-mono">
            {status || 'Ready to simulate...'}
          </div>
        </div>
      </div>
    </div>
  );
}
