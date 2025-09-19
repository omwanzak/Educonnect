import React from 'react';
import { useMessage } from '../context/MessageContext';
import Analytics from '../components/Analytics';
import ResponseFeed from '../components/ResponseFeed';
import ParentSimulator from '../components/ParentSimulator';

export default function DashboardPage() {
  const { openMessageModal } = useMessage();

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Analytics />
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 text-center">
            <h3 className="text-lg font-medium text-slate-900 mb-3">Ready to communicate?</h3>
            <p className="text-sm text-slate-500 mb-4">Send a message to a whole class or a single parent.</p>
            <button onClick={() => openMessageModal()} className="primary-button font-medium py-3 px-6 rounded-lg">
              Send New Message
            </button>
          </div>
        </div>
        <div className="lg:col-span-1 space-y-6">
          <ResponseFeed />
        </div>
      </div>
      <div className="mt-8">
        <ParentSimulator />
      </div>
    </>
  );
}
