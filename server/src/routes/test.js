const express = require('express');
const { run, all, get } = require('../db');

module.exports = function(db) {
  const router = express.Router();

  // Test route to list parents
  router.get('/test/parents', async (req, res) => {
    try {
      const parents = await all(db, 'SELECT id, name, phone FROM parents LIMIT 10');
      res.json(parents);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

// Test endpoint to update parent phone
router.post('/update-phone', async (req, res) => {
  try {
    const { parent_id, new_phone } = req.body;
    await db.run('UPDATE parents SET phone = ? WHERE id = ?', [new_phone, parent_id]);
    res.json({ success: true, message: `Updated parent ${parent_id} phone to ${new_phone}` });
  } catch (error) {
    console.error('Error updating parent phone:', error);
    res.status(500).json({ error: error.message });
  }
});

// Test endpoint to link student to parent
router.post('/link-student', async (req, res) => {
  try {
    const { parent_id, student_id } = req.body;
    // First check if the relationship already exists
    const existing = await db.get('SELECT * FROM student_parents WHERE student_id = ? AND parent_id = ?', [student_id, parent_id]);
    
    if (existing) {
      res.json({ success: true, message: `Student ${student_id} already linked to parent ${parent_id}` });
    } else {
      await db.run('INSERT INTO student_parents (student_id, parent_id) VALUES (?, ?)', [student_id, parent_id]);
      res.json({ success: true, message: `Linked student ${student_id} to parent ${parent_id}` });
    }
  } catch (error) {
    console.error('Error linking student to parent:', error);
    res.status(500).json({ error: error.message });
  }
});  // Test route to check message logs for a parent
  router.get('/test/messages/:phone', async (req, res) => {
    const { phone } = req.params;
    
    try {
      const parent = await get(db, 'SELECT * FROM parents WHERE phone = ?', [phone]);
      if (!parent) {
        return res.json({ error: 'Parent not found', phone });
      }

      const messages = await all(db, `
        SELECT 
          ml.id, ml.message_id, ml.status, ml.at_message_id,
          m.content, m.sent_at
        FROM message_log ml 
        JOIN messages m ON ml.message_id = m.id 
        WHERE ml.parent_id = ? 
        ORDER BY ml.id DESC LIMIT 10
      `, [parent.id]);

      res.json({ parent, messages });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Test route to check parent-student relationships
  router.get('/test/parent-students/:phone', async (req, res) => {
    const { phone } = req.params;
    
    try {
      const parent = await get(db, 'SELECT * FROM parents WHERE phone = ?', [phone]);
      if (!parent) {
        return res.json({ error: 'Parent not found', phone });
      }

      const students = await all(db, `
        SELECT s.id, s.name, s.student_id, c.name as class_name 
        FROM students s 
        LEFT JOIN classes c ON s.class_id = c.id 
        WHERE s.parent_id = ? AND s.status = 'active'
        ORDER BY s.name
      `, [parent.id]);

      res.json({ parent, students });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
