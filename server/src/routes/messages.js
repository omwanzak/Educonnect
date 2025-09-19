const express = require('express')
const { run, get, all } = require('../db')

module.exports = function(db, AT, broadcast) {
  const router = express.Router()

  router.post('/messages/send', async (req, res) => {
    try {
      const { teacher_id, content } = req.body
      if (!teacher_id || !content) return res.status(400).json({ error: 'teacher_id and content required' })

      const { id: message_id } = await run(db, 'INSERT INTO messages (teacher_id, content, message_type) VALUES (?, ?, ?)', [teacher_id, content, 'sms'])

      const parents = await all(db, 'SELECT phone FROM parents WHERE teacher_id = ?', [teacher_id])
      const numbers = parents.map(p => p.phone)

      if (AT && numbers.length > 0) {
        try {
          const sms = AT.SMS
          await sms.send({ to: numbers, message: content })
        } catch (e) {
          console.warn('[AfricaTalking] send failed:', e.message)
        }
      }

      broadcast({ type: 'message_sent', payload: { message_id, teacher_id, count: numbers.length } })
      res.status(202).json({ message_id, queued: true, recipients: numbers.length })
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  // Africa's Talking SMS webhook
  router.post('/messages/webhook', async (req, res) => {
    try {
      const { to, from, text, date, id, linkId } = req.body || {}
      // Minimal parse: store response without strict linking
      const parent = await get(db, 'SELECT id FROM parents WHERE phone = ?', [from])
      const message = await get(db, 'SELECT id FROM messages ORDER BY id DESC LIMIT 1')
      const parent_id = parent?.id || null
      const message_id = message?.id || null
      await run(db, 'INSERT INTO responses (message_id, parent_id, response_text, response_type) VALUES (?, ?, ?, ?)', [
        message_id, parent_id, text || '', 'sms'
      ])
      broadcast({ type: 'response_received', payload: { message_id, parent_id, response_text: text, received_at: new Date().toISOString() } })
      res.status(200).json({ status: 'ok' })
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  return router
}
