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
      const rows = await all(db, `
        SELECT 
          p.*, 
          ml.status as last_message_status,
          GROUP_CONCAT(c.name) as classes
        FROM parents p
        LEFT JOIN (
          SELECT parent_id, status, ROW_NUMBER() OVER(PARTITION BY parent_id ORDER BY id DESC) as rn
          FROM message_log
        ) ml ON p.id = ml.parent_id AND ml.rn = 1
        LEFT JOIN class_parents cp ON p.id = cp.parent_id
        LEFT JOIN classes c ON cp.class_id = c.id
        WHERE p.teacher_id = ? 
        GROUP BY p.id
        ORDER BY p.id DESC
      `, [id])
      // The GROUP_CONCAT will result in a comma-separated string. Let's split it into an array.
      const parents = rows.map(p => ({
        ...p,
        classes: p.classes ? p.classes.split(',') : []
      }));
      res.json(parents)
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  return router
}
