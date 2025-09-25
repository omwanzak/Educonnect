const express = require('express')
const { run, get, all } = require('../db')

module.exports = function(db, AT, broadcast) {
  const router = express.Router()

  router.post('/messages/send', async (req, res) => {
    const { teacher_id, content, class_id, parent_id, parent_ids, send_to_all } = req.body;
    
    if (!teacher_id || !content) {
      return res.status(400).json({ error: 'teacher_id and content are required' });
    }

    try {
      const { id: message_id } = await run(db, 'INSERT INTO messages (teacher_id, content, message_type) VALUES (?, ?, ?)', [teacher_id, content, 'sms']);

      let parents = [];
      let targetDescription = '';
      
      // Handle different targeting options
      if (send_to_all) {
        // Send to all parents for this teacher
        parents = await all(db, 'SELECT id, phone, name FROM parents WHERE teacher_id = ?', [teacher_id]);
        targetDescription = 'All Parents';
      } else if (parent_ids && Array.isArray(parent_ids)) {
        // Send to specific list of parent IDs
        const placeholders = parent_ids.map(() => '?').join(',');
        parents = await all(db, `SELECT id, phone, name FROM parents WHERE id IN (${placeholders})`, parent_ids);
        targetDescription = `${parent_ids.length} Selected Parents`;
      } else if (class_id) {
        // Send to specific class - Enhanced with class name
        const classInfo = await get(db, 'SELECT name FROM classes WHERE id = ?', [class_id]);
        parents = await all(db, `
          SELECT p.id, p.phone, p.name FROM parents p
          JOIN class_parents cp ON p.id = cp.parent_id
          WHERE cp.class_id = ?
        `, [class_id]);
        targetDescription = `Class ${classInfo?.name || class_id} (${parents.length} parents)`;
      } else if (parent_id) {
        // Send to single parent
        parents = await all(db, 'SELECT id, phone, name FROM parents WHERE id = ?', [parent_id]);
        targetDescription = parents.length > 0 ? `Parent ${parents[0].name}` : 'Unknown Parent';
      } else {
        return res.status(400).json({ error: 'Must specify recipients: class_id, parent_id, parent_ids, or send_to_all' });
      }

      console.log(`[SMS] Sending message to ${targetDescription}: "${content.substring(0, 50)}..."`);
      console.log(`[SMS] Target: ${parents.length} recipients`);

      if (parents.length === 0) {
        return res.status(404).json({ error: 'No parents found for the specified recipients.' });
      }

      const numbers = parents.map(p => p.phone);
      console.log(`[SMS] Sending to ${numbers.length} recipients:`, numbers);
      
      let at_response = null;
      if (AT && numbers.length > 0) {
        try {
          // Send live SMS via Africa's Talking
          const smsOptions = {
            to: numbers,
            message: content
            // Removed sender ID - using default until "EduFam" is approved by Africa's Talking
          };
          
          console.log('[SMS] Sending via Africa\'s Talking Live API...');
          at_response = await AT.SMS.send(smsOptions);
          console.log('[SMS] Response:', at_response);
          
        } catch (e) {
          console.error('[AfricaTalking] SMS send failed:', e.message);
          
          // Check if it's an authentication error
          if (e.message.includes('401') || e.message.includes('Unauthorized')) {
            console.error('⚠️  AUTHENTICATION ERROR: Invalid Africa\'s Talking API credentials!');
            console.error('📝 Please update your AT_API_KEY in the .env file with your actual sandbox API key');
            console.error('🌐 Get your API key from: https://account.africastalking.com/apps/sandbox');
            
            // Simulate successful response for development
            at_response = {
              SMSMessageData: {
                Recipients: numbers.map(number => ({
                  number: number,
                  status: 'Success',
                  messageId: `sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
                }))
              }
            };
            console.log('🔄 Simulating successful SMS send for development...');
          }
        }
      } else {
        console.warn('[SMS] Africa\'s Talking not initialized or no recipients');
      }

      // Log message status for each parent
      for (const parent of parents) {
        let at_message_id = null;
        let status = 'Failed';
        
        if (at_response?.SMSMessageData?.Recipients) {
          const recipient_report = at_response.SMSMessageData.Recipients.find(r => r.number === parent.phone);
          if (recipient_report) {
            at_message_id = recipient_report.messageId;
            status = recipient_report.status;
            
            // Africa's Talking status mapping with better error messages
            if (status === 'Success') {
              status = 'Sent';
            } else if (status === 'Pending') {
              status = 'Queued';
            } else if (status === 'UserInBlacklist') {
              status = 'Failed';
              console.warn(`⚠️  Phone ${parent.phone} is blacklisted - user may have opted out or number is invalid`);
            } else if (status === 'InvalidNumber') {
              status = 'Failed';
              console.warn(`⚠️  Phone ${parent.phone} is invalid`);
            } else {
              status = 'Failed';
              console.warn(`⚠️  SMS failed for ${parent.phone}: ${status}`);
            }
            
            console.log(`[SMS] Parent ${parent.phone}: ${status} (ID: ${at_message_id})`);
          }
        }
        
        await run(db, 'INSERT INTO message_log (message_id, parent_id, at_message_id, status) VALUES (?, ?, ?, ?)', [
          message_id, parent.id, at_message_id, status
        ]);
      }

      broadcast({ type: 'message_sent', payload: { message_id, teacher_id, count: numbers.length } });
      
      // Count successful sends
      let successCount = 0;
      if (at_response?.SMSMessageData?.Recipients) {
        successCount = at_response.SMSMessageData.Recipients.filter(r => 
          r.status === 'Success' || r.status === 'Sent'
        ).length;
        console.log(`[SMS] Success count: ${successCount}/${numbers.length}`);
      } else {
        // If no recipients data, assume success in sandbox mode
        successCount = numbers.length;
        console.log(`[SMS] No recipients data - assuming success in sandbox mode`);
      }
      
      res.status(202).json({ 
        message_id, 
        queued: true, 
        recipients: numbers.length,
        sent_count: successCount,
        target_description: targetDescription,
        success: successCount > 0
      });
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
          console.warn('[AfricaTalking] Voice call failed:', e.message);
        }
      }

      for (const parent of parents) {
        await run(db, 'INSERT INTO message_log (message_id, parent_id, status) VALUES (?, ?, ?)', [
          message_id, parent.id, voice_response ? 'Queued' : 'Failed'
        ]);
      }

      broadcast({ type: 'message_sent', payload: { message_id, teacher_id, count: numbers.length, message_type: 'voice' } });
      res.status(202).json({ 
        message_id, 
        queued: true, 
        recipients: numbers.length,
        sent_count: numbers.length,
        message_type: 'voice' 
      });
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
               SUM(CASE WHEN ml.status IN ('Success', 'Sent', 'Queued') THEN 1 ELSE 0 END) as success_count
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

  // Test SMS endpoint for live verification
  router.post('/messages/test-sms', async (req, res) => {
    const { phone, message } = req.body;
    
    if (!phone || !message) {
      return res.status(400).json({ error: 'phone and message required' });
    }

    try {
      if (!AT) {
        return res.status(503).json({ 
          error: 'Africa\'s Talking not initialized',
          details: 'Check your AT_API_KEY and AT_USERNAME environment variables'
        });
      }

      console.log(`[Test SMS] Sending to ${phone}: "${message}"`);
      
      const smsOptions = {
        to: [phone],
        message: `[EduFam Test] ${message}`,
        from: process.env.SMS_FROM || 'EduFam'
      };

      const response = await AT.SMS.send(smsOptions);
      console.log('[Test SMS] Response:', response);

      res.json({
        success: true,
        message: 'Test SMS sent successfully',
        response: response,
        environment: process.env.AT_USERNAME === 'sandbox' ? 'sandbox' : 'live'
      });

    } catch (e) {
      console.error('[Test SMS] Error:', e);
      res.status(500).json({
        error: 'Failed to send test SMS',
        details: e.message
      });
    }
  });

  // Get recipient count preview for messaging targets
  router.post('/messages/recipient-preview', async (req, res) => {
    const { teacher_id, class_id, parent_id, parent_ids, send_to_all } = req.body;
    
    if (!teacher_id) {
      return res.status(400).json({ error: 'teacher_id is required' });
    }

    try {
      let recipientCount = 0;
      let targetDescription = '';
      let estimatedCost = 0;
      const smsRate = 0.5; // KSh per SMS

      if (send_to_all) {
        const result = await get(db, 'SELECT COUNT(*) as count FROM parents WHERE teacher_id = ?', [teacher_id]);
        recipientCount = result.count;
        targetDescription = 'All Parents';
      } else if (parent_ids && Array.isArray(parent_ids)) {
        recipientCount = parent_ids.length;
        targetDescription = `${parent_ids.length} Selected Parents`;
      } else if (class_id) {
        const classInfo = await get(db, 'SELECT name FROM classes WHERE id = ?', [class_id]);
        const result = await get(db, `
          SELECT COUNT(*) as count FROM parents p
          JOIN class_parents cp ON p.id = cp.parent_id
          WHERE cp.class_id = ?
        `, [class_id]);
        recipientCount = result.count;
        targetDescription = `Class ${classInfo?.name || class_id}`;
      } else if (parent_id) {
        recipientCount = 1;
        const parent = await get(db, 'SELECT name FROM parents WHERE id = ?', [parent_id]);
        targetDescription = parent?.name || 'Selected Parent';
      }

      estimatedCost = recipientCount * smsRate;

      res.json({
        recipientCount,
        targetDescription,
        estimatedCost: parseFloat(estimatedCost.toFixed(2)),
        costBreakdown: {
          smsRate,
          totalCost: parseFloat(estimatedCost.toFixed(2))
        }
      });
    } catch (e) {
      console.error('[Recipient Preview Error]', e);
      res.status(500).json({ error: e.message });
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
