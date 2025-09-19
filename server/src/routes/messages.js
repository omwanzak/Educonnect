const express = require('express')
const { run, get, all } = require('../db')

module.exports = function(db, AT, broadcast) {
  const router = express.Router()

  router.post('/messages/send', async (req, res) => {
    const { teacher_id, content } = req.body
    if (!teacher_id || !content) return res.status(400).json({ error: 'teacher_id and content required' })

    try {
      const { id: message_id } = await run(db, 'INSERT INTO messages (teacher_id, content, message_type) VALUES (?, ?, ?)', [teacher_id, content, 'sms'])

      const parents = await all(db, 'SELECT id, phone FROM parents WHERE teacher_id = ?', [teacher_id])
      if (parents.length === 0) {
        return res.status(202).json({ message_id, queued: true, recipients: 0, warning: 'No parents found for this teacher.' })
      }

      const numbers = parents.map(p => p.phone)
      let at_response = null
      if (AT) {
        try {
          at_response = await AT.SMS.send({ to: numbers, message: content })
        } catch (e) {
          console.warn('[AfricaTalking] send failed:', e.message)
          // Still proceed to log messages, but with a failed status
        }
      }

      for (const parent of parents) {
        const recipient_report = at_response?.SMSMessageData?.Recipients.find(r => r.number === parent.phone)
        const at_message_id = recipient_report?.messageId || null
        const status = recipient_report?.status || 'Failed'
        await run(db, 'INSERT INTO message_log (message_id, parent_id, at_message_id, status) VALUES (?, ?, ?, ?)', [
          message_id, parent.id, at_message_id, status
        ])
      }

      broadcast({ type: 'message_sent', payload: { message_id, teacher_id, count: numbers.length } })
      res.status(202).json({ message_id, queued: true, recipients: numbers.length })
    } catch (e) {
      console.error('[DB Error] Failed to log message send:', e)
      res.status(500).json({ error: 'Failed to process message request.' })
    }
  })

  router.post('/messages/webhook', async (req, res) => {
    try {
      const { from, text } = req.body
      if (!from || !text) return res.status(400).json({ error: 'Invalid webhook payload' })

      // Find parent by phone number
      const parent = await get(db, 'SELECT id FROM parents WHERE phone = ?', [from])
      if (!parent) {
        console.warn(`[Webhook] Received message from unknown number: ${from}`)
        return res.status(404).json({ error: 'Parent not found' })
      }

      // Find the last message sent to this parent to associate the reply
      const last_message_log = await get(db, 'SELECT message_id FROM message_log WHERE parent_id = ? ORDER BY id DESC LIMIT 1', [parent.id])
      if (!last_message_log) {
        console.warn(`[Webhook] No message log found for parent: ${parent.id}`)
        return res.status(404).json({ error: 'No prior message found for this parent' })
      }

      const { message_id } = last_message_log
      const { id: response_id } = await run(db, 'INSERT INTO responses (message_id, parent_id, response_text, response_type) VALUES (?, ?, ?, ?)', [
        message_id, parent.id, text, 'sms'
      ])

      broadcast({ type: 'response_received', payload: { response_id, message_id, parent_id: parent.id, response_text: text, received_at: new Date().toISOString() } })
      res.status(200).json({ status: 'ok' })
    } catch (e) {
      console.error('[Webhook Error]', e)
      res.status(500).json({ error: e.message })
    }
  })

  // Africa's Talking Delivery Report webhook
  router.post('/messages/delivery-report', async (req, res) => {
    try {
      const { id, status } = req.body;
      if (!id) return res.status(400).json({ error: 'Invalid delivery report payload' });

      await run(db, 'UPDATE message_log SET status = ? WHERE at_message_id = ?', [status, id]);

      const updated_log = await get(db, 'SELECT message_id, parent_id FROM message_log WHERE at_message_id = ?', [id]);
      if (updated_log) {
        broadcast({ type: 'delivery_status_update', payload: { ...updated_log, status } });
      }

      res.status(200).json({ status: 'ok' });
    } catch (e) {
      console.error('[Delivery Report Error]', e);
      res.status(500).json({ error: e.message });
    }
  });

  return router
}
