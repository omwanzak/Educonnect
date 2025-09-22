const express = require('express')
const { run, get } = require('../db')

module.exports = function(db) {
  const router = express.Router()

  router.post('/parents', async (req, res) => {
    try {
      const { name, phone, teacher_id, language_preference = 'en', preferred_channel = 'sms' } = req.body
      if (!name || !phone || !teacher_id) return res.status(400).json({ error: 'name, phone, teacher_id required' })
      const result = await run(db, 'INSERT INTO parents (name, phone, language_preference, preferred_channel, teacher_id) VALUES (?, ?, ?, ?, ?)', [
        name, phone, language_preference, preferred_channel, teacher_id
      ])
      const parent = await get(db, 'SELECT * FROM parents WHERE id = ?', [result.id])
      res.status(201).json(parent)
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  router.get('/parents/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const parent = await get(db, 'SELECT * FROM parents WHERE id = ?', [id]);
      if (!parent) return res.status(404).json({ error: 'Parent not found' });
      res.json(parent);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  router.put('/parents/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { name, phone, language_preference, preferred_channel } = req.body;
      
      if (!name || !phone) {
        return res.status(400).json({ error: 'name and phone are required' });
      }

      await run(db, `
        UPDATE parents 
        SET name = ?, phone = ?, language_preference = ?, preferred_channel = ?
        WHERE id = ?
      `, [name, phone, language_preference || 'en', preferred_channel || 'sms', id]);

      const updatedParent = await get(db, 'SELECT * FROM parents WHERE id = ?', [id]);
      res.json(updatedParent);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  return router
}
