const express = require('express');
const { run, all, get } = require('../db');

module.exports = function(db) {
  const router = express.Router();

  // Create a new template
  router.post('/templates', async (req, res) => {
    try {
      const { name, content, teacher_id } = req.body;
      if (!name || !content || !teacher_id) return res.status(400).json({ error: 'name, content, and teacher_id required' });
      const result = await run(db, 'INSERT INTO message_templates (name, content, teacher_id) VALUES (?, ?, ?)', [name, content, teacher_id]);
      const newTemplate = await get(db, 'SELECT * FROM message_templates WHERE id = ?', [result.id]);
      res.status(201).json(newTemplate);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Get all templates for a teacher
  router.get('/teachers/:teacherId/templates', async (req, res) => {
    try {
      const { teacherId } = req.params;
      const templates = await all(db, 'SELECT * FROM message_templates WHERE teacher_id = ?', [teacherId]);
      res.json(templates);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Update a template
  router.put('/templates/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { name, content } = req.body;
      if (!name || !content) return res.status(400).json({ error: 'name and content required' });
      await run(db, 'UPDATE message_templates SET name = ?, content = ? WHERE id = ?', [name, content, id]);
      const updatedTemplate = await get(db, 'SELECT * FROM message_templates WHERE id = ?', [id]);
      res.json(updatedTemplate);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Delete a template
  router.delete('/templates/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await run(db, 'DELETE FROM message_templates WHERE id = ?', [id]);
      res.status(200).json({ message: 'Template deleted' });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  return router;
}
