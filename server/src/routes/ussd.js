const express = require('express')
const { run, get } = require('../db')

module.exports = function(db, broadcast) {
  const router = express.Router()

  router.post('/ussd/callback', async (req, res) => {
    res.set('Content-Type', 'text/plain')
    const { text = '', phoneNumber } = req.body

    if (!phoneNumber) return res.send('END Invalid request from network.')

    const parent = await get(db, 'SELECT * FROM parents WHERE phone = ?', [phoneNumber])
    if (!parent) return res.send('END You are not registered on EduFam.')

    // Get the latest successfully sent message for this parent
    const last_log = await get(db, `
      SELECT ml.message_id, m.content 
      FROM message_log ml 
      JOIN messages m ON ml.message_id = m.id 
      WHERE ml.parent_id = ? AND ml.status = 'Sent'
      ORDER BY ml.id DESC LIMIT 1
    `, [parent.id])
    
    if (!last_log) return res.send('END No messages found for you.')

    const short_content = last_log.content.substring(0, 30)

    let response_text = ''

    if (text === '') {
      response_text = `CON Reply to "${short_content}..."\n1. Acknowledge\n2. Request Callback`
    } else if (text === '1') {
      await run(db, 'INSERT INTO responses (message_id, parent_id, response_text, response_type) VALUES (?, ?, ?, ?)', [
        last_log.message_id, parent.id, 'Acknowledged', 'ussd'
      ])
      broadcast({ type: 'response_received', payload: { message_id: last_log.message_id, parent_id: parent.id, response_text: 'Acknowledged (USSD)' } })
      response_text = 'END Thank you for your feedback.'
    } else if (text === '2') {
      await run(db, 'INSERT INTO responses (message_id, parent_id, response_text, response_type) VALUES (?, ?, ?, ?)', [
        last_log.message_id, parent.id, 'Request Callback', 'ussd'
      ])
      broadcast({ type: 'response_received', payload: { message_id: last_log.message_id, parent_id: parent.id, response_text: 'Request Callback (USSD)' } })
      response_text = 'END The teacher will call you back shortly.'
    } else {
      response_text = 'END Invalid selection. Please try again.'
    }

    res.send(response_text)
  })

  return router
}
