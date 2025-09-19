import React, { useState, useCallback } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';

function getStatusColor(text) {
  const lowercased = text.toLowerCase();
  if (lowercased.includes('acknowledged')) return 'bg-emerald-100 text-emerald-800';
  if (lowercased.includes('callback')) return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-800';
}

export default function ResponseFeed() {
  const [responses, setResponses] = useState([]);

  const handleMessage = useCallback((event) => {
    if (event.type === 'response_received') {
      setResponses(prev => [event.payload, ...prev]);
    }
  }, []);

  useWebSocket(handleMessage);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-medium text-slate-900 mb-4">Live Parent Responses</h3>
      <ul className="space-y-3 h-96 overflow-y-auto">
        {responses.map((r, i) => (
          <li key={i} className="p-3 bg-white border border-slate-200 rounded-md shadow-sm">
            <p className="text-slate-800 text-sm mb-1">{r.response_text}</p>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Parent ID: {r.parent_id}</span>
              <span className={`px-2 py-0.5 rounded-full ${getStatusColor(r.response_text)}`}>
                {new Date(r.received_at || Date.now()).toLocaleTimeString()}
              </span>
            </div>
          </li>
        ))}
        {responses.length === 0 && (
          <div className="text-center text-slate-500 py-10">
            <p>No responses yet.</p>
            <p className="text-xs">Incoming parent replies will appear here in real-time.</p>
          </div>
        )}
      </ul>
    </div>
  );
}
