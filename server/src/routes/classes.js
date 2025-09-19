const express = require('express');
const { run, all, get } = require('../db');

module.exports = function(db) {
  const router = express.Router();

  // Create a new class
  router.post('/classes', async (req, res) => {
    try {
      const { name, teacher_id } = req.body;
      if (!name || !teacher_id) return res.status(400).json({ error: 'name and teacher_id required' });
      const result = await run(db, 'INSERT INTO classes (name, teacher_id) VALUES (?, ?)', [name, teacher_id]);
      const newClass = await get(db, 'SELECT * FROM classes WHERE id = ?', [result.id]);
      res.status(201).json(newClass);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Get all classes for a teacher
  router.get('/teachers/:teacherId/classes', async (req, res) => {
    try {
      const { teacherId } = req.params;
      const classes = await all(db, 'SELECT * FROM classes WHERE teacher_id = ?', [teacherId]);
      res.json(classes);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Assign a parent to a class
  router.post('/classes/:classId/parents', async (req, res) => {
    try {
      const { classId } = req.params;
      const { parent_id } = req.body;
      if (!parent_id) return res.status(400).json({ error: 'parent_id required' });
      await run(db, 'INSERT INTO class_parents (class_id, parent_id) VALUES (?, ?)', [classId, parent_id]);
      res.status(201).json({ message: 'Parent assigned to class' });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Remove a parent from a class
  router.delete('/classes/:classId/parents/:parentId', async (req, res) => {
    try {
      const { classId, parentId } = req.params;
      await run(db, 'DELETE FROM class_parents WHERE class_id = ? AND parent_id = ?', [classId, parentId]);
      res.status(200).json({ message: 'Parent removed from class' });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Update a class
  router.put('/classes/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { name } = req.body;
      if (!name) return res.status(400).json({ error: 'name required' });
      await run(db, 'UPDATE classes SET name = ? WHERE id = ?', [name, id]);
      const updatedClass = await get(db, 'SELECT * FROM classes WHERE id = ?', [id]);
      res.json(updatedClass);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Delete a class
  router.delete('/classes/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await run(db, 'DELETE FROM classes WHERE id = ?', [id]);
      res.status(200).json({ message: 'Class deleted' });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  return router;
}
