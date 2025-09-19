const express = require('express')
const { run, all, get } = require('../db')

module.exports = function(db) {
  const router = express.Router()

  router.post('/teachers/register', async (req, res) => {
    try {
      const { name, phone, school_name } = req.body
      if (!name || !phone) return res.status(400).json({ error: 'name and phone required' })
      const result = await run(db, 'INSERT INTO teachers (name, phone, school_name) VALUES (?, ?, ?)', [name, phone, school_name || null])
      const teacher = await get(db, 'SELECT * FROM teachers WHERE id = ?', [result.id])
      res.status(201).json(teacher)
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  router.get('/teachers/:id/parents', async (req, res) => {
    try {
      const { id } = req.params
      const rows = await all(db, 'SELECT * FROM parents WHERE teacher_id = ? ORDER BY id DESC', [id])
      res.json(rows)
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  return router
}
