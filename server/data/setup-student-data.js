const fs = require('fs');
const { getDb } = require('../src/db');

async function setupStudentData() {
  const db = getDb();
  
  try {
    const sql = fs.readFileSync(__dirname + '/student_data.sql', 'utf8');
    
    // Split by semicolon and execute each statement
    const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);
    
    for (const statement of statements) {
      if (statement.trim().length > 0) {
        await new Promise((resolve, reject) => {
          db.run(statement.trim(), function(err) {
            if (err) {
              console.error('Error executing statement:', statement.substring(0, 50) + '...');
              console.error(err.message);
              reject(err);
            } else {
              resolve();
            }
          });
        });
      }
    }
    
    console.log('✅ Student data tables created successfully!');
    console.log('📊 Sample data inserted for students, events, results, and attendance');
    
  } catch (error) {
    console.error('❌ Error setting up student data:', error.message);
  }
}

setupStudentData();
