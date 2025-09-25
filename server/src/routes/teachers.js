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
          GROUP_CONCAT(c.name) as classes,
          GROUP_CONCAT(c.id) as class_ids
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
        classes: p.classes ? p.classes.split(',') : [],
        class_ids: p.class_ids ? p.class_ids.split(',').map(id => parseInt(id)) : []
      }));
      res.json(parents)
    } catch (e) {
      res.status(500).json({ error: e.message })
    }
  })

  // New endpoint: Get parents grouped by classes for messaging
  router.get('/teachers/:id/parents-by-class', async (req, res) => {
    try {
      const { id } = req.params;
      
      // Get all classes for this teacher with parent counts
      const classes = await all(db, `
        SELECT 
          c.id,
          c.name,
          COUNT(cp.parent_id) as parent_count
        FROM classes c
        LEFT JOIN class_parents cp ON c.id = cp.class_id
        WHERE c.teacher_id = ?
        GROUP BY c.id, c.name
        ORDER BY c.name
      `, [id]);

      // Get parents for each class
      const classesWithParents = await Promise.all(
        classes.map(async (classItem) => {
          const parents = await all(db, `
            SELECT 
              p.id,
              p.name,
              p.phone,
              p.language_preference,
              p.preferred_channel,
              ml.status as last_message_status
            FROM parents p
            JOIN class_parents cp ON p.id = cp.parent_id
            LEFT JOIN (
              SELECT parent_id, status, ROW_NUMBER() OVER(PARTITION BY parent_id ORDER BY id DESC) as rn
              FROM message_log
            ) ml ON p.id = ml.parent_id AND ml.rn = 1
            WHERE cp.class_id = ? AND p.teacher_id = ?
            ORDER BY p.name
          `, [classItem.id, id]);

          return {
            ...classItem,
            parents
          };
        })
      );

      // Get parents not assigned to any class
      const unassignedParents = await all(db, `
        SELECT 
          p.id,
          p.name,
          p.phone,
          p.language_preference,
          p.preferred_channel,
          ml.status as last_message_status
        FROM parents p
        LEFT JOIN class_parents cp ON p.id = cp.parent_id
        LEFT JOIN (
          SELECT parent_id, status, ROW_NUMBER() OVER(PARTITION BY parent_id ORDER BY id DESC) as rn
          FROM message_log
        ) ml ON p.id = ml.parent_id AND ml.rn = 1
        WHERE cp.parent_id IS NULL AND p.teacher_id = ?
        ORDER BY p.name
      `, [id]);

      res.json({
        classes: classesWithParents,
        unassigned: unassignedParents,
        summary: {
          total_classes: classes.length,
          total_parents: classesWithParents.reduce((sum, c) => sum + c.parent_count, 0) + unassignedParents.length,
          unassigned_count: unassignedParents.length
        }
      });
    } catch (e) {
      console.error('Error fetching parents by class:', e);
      res.status(500).json({ error: e.message });
    }
  })

  return router
}
