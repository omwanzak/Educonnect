const express = require('express')
const { all } = require('../db')

module.exports = function(db) {
  const router = express.Router()

  router.get('/analytics/:teacherId', async (req, res) => {
    try {
      const { teacherId } = req.params
      const totalParents = await all(db, 'SELECT COUNT(*) as c FROM parents WHERE teacher_id = ?', [teacherId])
      const totalMessages = await all(db, 'SELECT COUNT(*) as c FROM messages WHERE teacher_id = ?', [teacherId])
      const totalResponses = await all(db, `
        SELECT COUNT(r.id) as c FROM responses r
        INNER JOIN messages m ON r.message_id = m.id
        WHERE m.teacher_id = ?
      `, [teacherId])
      res.json({
        teacherId: Number(teacherId),
        parents: totalParents[0]?.c || 0,
        messages: totalMessages[0]?.c || 0,
        responses: totalResponses[0]?.c || 0,
      })
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  return router
}
