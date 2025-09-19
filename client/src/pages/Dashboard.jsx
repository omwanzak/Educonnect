import React, { useState } from 'react';
import Analytics from '../components/Analytics';
import SendMessageForm from '../components/SendMessageForm';
import ResponseFeed from '../components/ResponseFeed';
import ParentManager from '../components/ParentManager';
import ParentSimulator from '../components/ParentSimulator';

function Sidebar({ isOpen, setIsOpen }) {
  return (
    <>
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out md:relative md:translate-x-0`}>
        <div className="flex items-center justify-between p-6">
          <div className="text-2xl font-bold text-blue-900">EduFam</div>
          <button onClick={() => setIsOpen(false)} className="md:hidden p-1">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <nav className="space-y-2 px-6">
          <a href="#" className="block py-2.5 px-4 rounded-md bg-blue-100 text-blue-900 font-semibold">Dashboard</a>
          <a href="#" className="block py-2.5 px-4 rounded-md hover:bg-slate-100 text-slate-600">Parents</a>
          <a href="#" className="block py-2.5 px-4 rounded-md hover:bg-slate-100 text-slate-600">Messages</a>
          <a href="#" className="block py-2.5 px-4 rounded-md hover:bg-slate-100 text-slate-600">Analytics</a>
        </nav>
      </aside>
      {isOpen && <div onClick={() => setIsOpen(false)} className="fixed inset-0 bg-black opacity-50 z-20 md:hidden"></div>}
    </>
  );
}

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div className="flex-1 flex flex-col">
        <header className="bg-white shadow-sm border-b border-slate-200 z-10">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden mr-4 p-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-xl font-semibold text-slate-900">Teacher Dashboard</h1>
          </div>
        </header>
        <main className="p-6 flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Analytics />
              <SendMessageForm />
            </div>
            <div className="lg:col-span-1 space-y-6">
              <ResponseFeed />
            </div>
          </div>
          <div className="mt-6">
            <ParentManager />
          </div>
          <div className="mt-6">
            <ParentSimulator />
          </div>
        </main>
      </div>
    </div>
  );
}
