const express = require('express')
const { run, get, all } = require('../db')

module.exports = function(db, AT, broadcast) {
  const router = express.Router()

  router.post('/messages/send', async (req, res) => {
    const { teacher_id, content, class_id, parent_id } = req.body;
    if (!teacher_id || !content || (!class_id && !parent_id)) {
      return res.status(400).json({ error: 'teacher_id, content, and class_id or parent_id required' });
    }

    try {
      const { id: message_id } = await run(db, 'INSERT INTO messages (teacher_id, content, message_type) VALUES (?, ?, ?)', [teacher_id, content, 'sms']);

      let parents = [];
      if (class_id) {
        parents = await all(db, `
          SELECT p.id, p.phone FROM parents p
          JOIN class_parents cp ON p.id = cp.parent_id
          WHERE cp.class_id = ?
        `, [class_id]);
      } else if (parent_id) {
        parents = await all(db, 'SELECT id, phone FROM parents WHERE id = ?', [parent_id]);
      }

      if (parents.length === 0) {
        return res.status(404).json({ error: 'No parents found for the given target.' });
      }

      const numbers = parents.map(p => p.phone);
      console.log({numbers});
      let at_response = null;
      if (AT && numbers.length > 0) {
        try {
          at_response = await AT.SMS.send({ to: numbers, message: content });
        } catch (e) {
          console.warn('[AfricaTalking] send failed:', e.message);
        }
      }

      for (const parent of parents) {
        const recipient_report = at_response?.SMSMessageData?.Recipients.find(r => r.number === parent.phone);
        const at_message_id = recipient_report?.messageId || null;
        const status = recipient_report?.status || 'Failed';
        await run(db, 'INSERT INTO message_log (message_id, parent_id, at_message_id, status) VALUES (?, ?, ?, ?)', [
          message_id, parent.id, at_message_id, status
        ]);
      }

      broadcast({ type: 'message_sent', payload: { message_id, teacher_id, count: numbers.length } });
      res.status(202).json({ message_id, queued: true, recipients: numbers.length });
    } catch (e) {
      console.error('[DB Error] Failed to process message request:', e);
      res.status(500).json({ error: 'Failed to process message request.' });
    }
  });

  // Send voice message
  router.post('/messages/send-voice', async (req, res) => {
    const { teacher_id, content, class_id, parent_id } = req.body;
    if (!teacher_id || !content || (!class_id && !parent_id)) {
      return res.status(400).json({ error: 'teacher_id, content, and class_id or parent_id required' });
    }

    try {
      const { id: message_id } = await run(db, 'INSERT INTO messages (teacher_id, content, message_type) VALUES (?, ?, ?)', [teacher_id, content, 'voice']);

      let parents = [];
      if (class_id) {
        parents = await all(db, `
          SELECT p.id, p.phone FROM parents p
          JOIN class_parents cp ON p.id = cp.parent_id
          WHERE cp.class_id = ?
        `, [class_id]);
      } else if (parent_id) {
        parents = await all(db, 'SELECT id, phone FROM parents WHERE id = ?', [parent_id]);
      }

      if (parents.length === 0) {
        return res.status(404).json({ error: 'No parents found for the given target.' });
      }

      const numbers = parents.map(p => p.phone);
      let voice_response = null;
      console.log({numbers});
      
      if (AT && numbers.length > 0) {
        try {
          // Convert text to speech using Africa's Talking Voice API
          voice_response = await AT.VOICE.call({
            callFrom: '+254712105173', // Use a virtual number or your Africa's Talking voice number
            callTo: numbers,
            text: content
          });
          console.log('[AfricaTalking] Voice call initiated:', voice_response);
        } catch (e) {
          console.warn('[AfricaTalking] Voice call failed:', e);
        }
      }

      for (const parent of parents) {
        await run(db, 'INSERT INTO message_log (message_id, parent_id, status) VALUES (?, ?, ?)', [
          message_id, parent.id, voice_response ? 'Queued' : 'Failed'
        ]);
      }

      broadcast({ type: 'message_sent', payload: { message_id, teacher_id, count: numbers.length, message_type: 'voice' } });
      res.status(202).json({ message_id, queued: true, recipients: numbers.length, message_type: 'voice' });
    } catch (e) {
      console.error('[DB Error] Failed to process voice message request:', e);
      res.status(500).json({ error: 'Failed to process voice message request.' });
    }
  });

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

  // Get all messages sent by a teacher
  router.get('/teachers/:teacher_id/messages', async (req, res) => {
    const { teacher_id } = req.params;
    
    try {
      const messages = await all(db, `
        SELECT m.id, m.content, m.sent_at, m.message_type,
               COUNT(ml.id) as recipient_count,
               SUM(CASE WHEN ml.status = 'Success' THEN 1 ELSE 0 END) as success_count
        FROM messages m
        LEFT JOIN message_log ml ON m.id = ml.message_id
        WHERE m.teacher_id = ?
        GROUP BY m.id
        ORDER BY m.sent_at DESC
      `, [teacher_id]);
      
      res.json(messages);
    } catch (e) {
      console.error('[DB Error] Failed to fetch messages:', e);
      res.status(500).json({ error: 'Failed to fetch messages' });
    }
  });

  // Get messages for a specific parent
  router.get('/parents/:parent_id/messages', async (req, res) => {
    const { parent_id } = req.params;
    
    try {
      const messages = await all(db, `
        SELECT m.id, m.content, m.sent_at, m.message_type,
               ml.status as delivery_status,
               ml.at_message_id
        FROM messages m
        JOIN message_log ml ON m.id = ml.message_id
        WHERE ml.parent_id = ?
        ORDER BY m.sent_at DESC
      `, [parent_id]);
      
      res.json(messages);
    } catch (e) {
      console.error('[DB Error] Failed to fetch parent messages:', e);
      res.status(500).json({ error: 'Failed to fetch parent messages' });
    }
  });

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
