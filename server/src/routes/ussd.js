const express = require('express')
const { run } = require('../db')

module.exports = function(db, broadcast) {
  const router = express.Router()

  router.post('/ussd/callback', async (req, res) => {
    // Africa's Talking USSD: expects text/plain response
    res.set('Content-Type', 'text/plain')
    const { text = '', phoneNumber = '' } = req.body || {}

    // Very basic menu
    if (!text) {
      return res.send('CON Welcome to EduFam\n1. Confirm receipt\n2. Need help')
    }

    if (text === '1') {
      // Optionally persist this as a response
      await run(db, 'INSERT INTO responses (message_id, parent_id, response_text, response_type) VALUES (?, ?, ?, ?)', [
        null, null, 'Confirmed receipt via USSD', 'ussd'
      ])
      broadcast({ type: 'response_received', payload: { parent_id: null, response_text: 'Confirmed via USSD', received_at: new Date().toISOString() } })
      return res.send('END Thank you for confirming.')
    }

    if (text === '2') {
      await run(db, 'INSERT INTO responses (message_id, parent_id, response_text, response_type) VALUES (?, ?, ?, ?)', [
        null, null, 'Needs help via USSD', 'ussd'
      ])
      broadcast({ type: 'response_received', payload: { parent_id: null, response_text: 'Needs help via USSD', received_at: new Date().toISOString() } })
      return res.send('END We will get back to you shortly.')
    }

    return res.send('END Thank you for using EduFam')
  })

  return router
}
