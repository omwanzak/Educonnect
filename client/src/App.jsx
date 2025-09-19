import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Header, Card } from './components/ui'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000'
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5000'
const DEFAULT_TEACHER_ID = 1

export default function App() {
  const [message, setMessage] = useState('Hello from EduFam!')
  const [parents, setParents] = useState([])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState('')
  const [responses, setResponses] = useState([])

  const wsRef = useRef(null)

  useEffect(() => {
    fetch(`${API_BASE}/api/teachers/${DEFAULT_TEACHER_ID}/parents`).then(r => r.json()).then(setParents).catch(() => setParents([]))
  }, [])

  useEffect(() => {
    const ws = new WebSocket(WS_URL)
    wsRef.current = ws
    ws.onmessage = (ev) => {
      try {
        const event = JSON.parse(ev.data)
        if (event.type === 'response_received') {
          setResponses(prev => [event.payload, ...prev])
        }
        if (event.type === 'message_sent') {
          setStatus('Message broadcast queued/sent')
          setTimeout(() => setStatus(''), 2500)
        }
      } catch {}
    }
    return () => ws.close()
  }, [])

  async function addParent(e) {
    e.preventDefault()
    setStatus('Adding parent...')
    try {
      const res = await fetch(`${API_BASE}/api/parents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, teacher_id: DEFAULT_TEACHER_ID })
      })
      if (!res.ok) throw new Error('Failed to add parent')
      const saved = await res.json()
      setParents(p => [saved, ...p])
      setName(''); setPhone('');
      setStatus('Parent added')
    } catch (err) {
      setStatus('Error adding parent')
    } finally {
      setTimeout(() => setStatus(''), 2500)
    }
  }

  async function sendMessage(e) {
    e.preventDefault()
    setStatus('Sending message...')
    try {
      const res = await fetch(`${API_BASE}/api/messages/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teacher_id: DEFAULT_TEACHER_ID, content: message })
      })
      if (!res.ok) throw new Error('Send failed')
      setStatus('Message sent')
    } catch {
      setStatus('Error sending message')
    } finally {
      setTimeout(() => setStatus(''), 2500)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="max-w-5xl mx-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Send Message">
          <form onSubmit={sendMessage} className="space-y-3">
            <textarea value={message} onChange={e => setMessage(e.target.value)} className="w-full p-3 border rounded-md input" rows={4} />
            <button className="primary-button font-medium py-2 px-4 rounded-md" type="submit">Send</button>
            {status && <div className="text-sm text-slate-600">{status}</div>}
          </form>
        </Card>
        <Card title="Add Parent">
          <form onSubmit={addParent} className="space-y-3">
            <input className="w-full p-2 border rounded-md input" value={name} onChange={e => setName(e.target.value)} placeholder="Parent name" />
            <input className="w-full p-2 border rounded-md input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone e.g. +254712345678" />
            <button className="secondary-button font-medium py-2 px-4 rounded-md" type="submit">Add Parent</button>
          </form>
        </Card>
        <Card title="Parents">
          <ul className="space-y-2">
            {parents.map(p => (
              <li key={p.id} className="flex items-center justify-between border rounded-md p-2">
                <span className="text-slate-800">{p.name}</span>
                <span className="text-slate-500 text-sm">{p.phone}</span>
              </li>
            ))}
            {parents.length === 0 && <div className="text-slate-500 text-sm">No parents yet</div>}
          </ul>
        </Card>
        <Card title="Responses (live)">
          <ul className="space-y-2">
            {responses.map((r, i) => (
              <li key={i} className="bg-slate-100 rounded-md p-2">
                <div className="text-slate-800 text-sm">{r.response_text}</div>
                <div className="text-slate-500 text-xs">parent {r.parent_id} · {new Date(r.received_at || Date.now()).toLocaleString()}</div>
              </li>
            ))}
            {responses.length === 0 && <div className="text-slate-500 text-sm">No responses yet</div>}
          </ul>
        </Card>
      </main>
    </div>
  )
}
