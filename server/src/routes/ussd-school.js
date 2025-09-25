const express = require('express');
const { run, get, all } = require('../db');

module.exports = function(db, broadcast) {
  const router = express.Router();

  // Main USSD service endpoint for *384*57472# (Africa's Talking assigned channel)
  router.post('/ussd/school-services', async (req, res) => {
    res.set('Content-Type', 'text/plain');
    const { text = '', phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.send('END Invalid request from network.');
    }

    try {
      // Check if parent exists
      const parent = await get(db, 'SELECT * FROM parents WHERE phone = ?', [phoneNumber]);
      if (!parent) {
        return res.send('END You are not registered as a parent in EduFam system. Please contact the school.');
      }

      // Get or create USSD session
      let session = await get(db, 'SELECT * FROM ussd_sessions WHERE phone_number = ?', [phoneNumber]);
      if (!session) {
        await run(db, 'INSERT INTO ussd_sessions (phone_number, current_step, session_data) VALUES (?, ?, ?)', 
          [phoneNumber, 'main_menu', JSON.stringify({})]);
        session = await get(db, 'SELECT * FROM ussd_sessions WHERE phone_number = ?', [phoneNumber]);
      }

      const response = await processUSSDMenu(db, session, text, parent);
      
      // Update session
      await run(db, 'UPDATE ussd_sessions SET current_step = ?, session_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [response.nextStep, JSON.stringify(response.sessionData), session.id]);

      res.send(response.message);

    } catch (error) {
      console.error('[USSD Error]', error);
      res.send('END Service temporarily unavailable. Please try again later.');
    }
  });

  return router;
};

async function processUSSDMenu(db, session, text, parent) {
  const sessionData = JSON.parse(session.session_data || '{}');
  const step = session.current_step;

  // Main menu
  if (text === '' || step === 'main_menu') {
    return {
      message: `CON Welcome to EduFam School Services (*384*57472#)
1. Student Information
2. School Events
3. Help`,
      nextStep: 'main_menu',
      sessionData: {}
    };
  }

  // Handle main menu selections
  if (step === 'main_menu') {
    if (text === '1') {
      // Get parent's students
      const students = await all(db, `
        SELECT s.id, s.name, s.student_id, c.name as class_name 
        FROM students s 
        LEFT JOIN classes c ON s.class_id = c.id 
        WHERE s.parent_id = ? AND s.status = 'active'
        ORDER BY s.name
      `, [parent.id]);

      if (students.length === 0) {
        return {
          message: 'END No students found linked to your account. Please contact the school.',
          nextStep: 'main_menu',
          sessionData: {}
        };
      }

      if (students.length === 1) {
        // Single student - go directly to student menu
        return {
          message: `CON Student: ${students[0].name} (${students[0].class_name || 'No Class'})
1. View Results
2. View Attendance
3. Back to Main Menu`,
          nextStep: 'student_menu',
          sessionData: { selectedStudent: students[0] }
        };
      } else {
        // Multiple students - show selection
        let message = 'CON Select your child:\n';
        students.forEach((student, index) => {
          message += `${index + 1}. ${student.name} (${student.class_name || 'No Class'})\n`;
        });
        message += `${students.length + 1}. Back to Main Menu`;

        return {
          message,
          nextStep: 'student_selection',
          sessionData: { students }
        };
      }
    } else if (text === '2') {
      // School Events
      const upcomingEvents = await all(db, `
        SELECT title, event_date, event_type 
        FROM school_events 
        WHERE event_date >= date('now') AND status = 'upcoming'
        ORDER BY event_date ASC LIMIT 5
      `);

      if (upcomingEvents.length === 0) {
        return {
          message: 'END No upcoming events at this time.',
          nextStep: 'main_menu',
          sessionData: {}
        };
      }

      let message = 'CON Upcoming School Events:\n';
      upcomingEvents.forEach((event, index) => {
        const eventDate = new Date(event.event_date).toLocaleDateString();
        message += `${index + 1}. ${event.title} (${eventDate})\n`;
      });
      message += `${upcomingEvents.length + 1}. Back to Main Menu`;

      return {
        message,
        nextStep: 'events_menu',
        sessionData: { events: upcomingEvents }
      };
    } else if (text === '3') {
      return {
        message: `END Help: EduFam School Services
- Dial *384*57472# to access services
- View your child's results and attendance
- Check upcoming school events
For support, call the school office.`,
        nextStep: 'main_menu',
        sessionData: {}
      };
    }
  }

  // Handle student selection
  if (step === 'student_selection') {
    const students = sessionData.students || [];
    const choice = parseInt(text);
    
    if (choice > 0 && choice <= students.length) {
      const selectedStudent = students[choice - 1];
      return {
        message: `CON Student: ${selectedStudent.name} (${selectedStudent.class_name || 'No Class'})
1. View Results
2. View Attendance
3. Back to Main Menu`,
        nextStep: 'student_menu',
        sessionData: { selectedStudent }
      };
    } else if (choice === students.length + 1) {
      // Back to main menu
      return processUSSDMenu(db, { ...session, current_step: 'main_menu' }, '', parent);
    }
  }

  // Handle student menu
  if (step === 'student_menu') {
    const selectedStudent = sessionData.selectedStudent;
    
    if (text.endsWith('1')) {
      // View Results
      const results = await all(db, `
        SELECT subject, score, max_score, grade, exam_type, term, academic_year, exam_date
        FROM student_results 
        WHERE student_id = ? 
        ORDER BY exam_date DESC LIMIT 5
      `, [selectedStudent.id]);

      if (results.length === 0) {
        return {
          message: `END No results found for ${selectedStudent.name}.`,
          nextStep: 'main_menu',
          sessionData: {}
        };
      }

      let message = `CON ${selectedStudent.name} - Recent Results:\n`;
      results.forEach((result, index) => {
        message += `${index + 1}. ${result.subject}: ${result.score}/${result.max_score} (${result.grade}) - ${result.exam_type}\n`;
      });
      message += `${results.length + 1}. Back`;

      return {
        message,
        nextStep: 'results_view',
        sessionData: { selectedStudent, results }
      };
    } else if (text.endsWith('2')) {
      // View Attendance
      const attendance = await all(db, `
        SELECT attendance_date, status, remarks
        FROM student_attendance 
        WHERE student_id = ? 
        ORDER BY attendance_date DESC LIMIT 10
      `, [selectedStudent.id]);

      if (attendance.length === 0) {
        return {
          message: `END No attendance records found for ${selectedStudent.name}.`,
          nextStep: 'main_menu',
          sessionData: {}
        };
      }

      let message = `CON ${selectedStudent.name} - Attendance (Last 10 days):\n`;
      let presentCount = 0;
      attendance.forEach((att, index) => {
        const date = new Date(att.attendance_date).toLocaleDateString();
        const statusEmoji = att.status === 'present' ? '✓' : att.status === 'absent' ? '✗' : '△';
        message += `${statusEmoji} ${date}: ${att.status}\n`;
        if (att.status === 'present') presentCount++;
      });
      
      const attendanceRate = Math.round((presentCount / attendance.length) * 100);
      message += `\nAttendance Rate: ${attendanceRate}%\n`;
      message += `${attendance.length + 1}. Back`;

      return {
        message,
        nextStep: 'attendance_view',
        sessionData: { selectedStudent, attendance }
      };
    } else if (text.endsWith('3')) {
      // Back to main menu
      return processUSSDMenu(db, { ...session, current_step: 'main_menu' }, '', parent);
    }
  }

  // Handle events menu
  if (step === 'events_menu') {
    const events = sessionData.events || [];
    const choice = parseInt(text.split('*').pop());
    
    if (choice > 0 && choice <= events.length) {
      const selectedEvent = events[choice - 1];
      const eventDate = new Date(selectedEvent.event_date).toLocaleDateString();
      return {
        message: `END Event: ${selectedEvent.title}
Date: ${eventDate}
Type: ${selectedEvent.event_type}

Thank you for using EduFam services!`,
        nextStep: 'main_menu',
        sessionData: {}
      };
    } else if (choice === events.length + 1) {
      // Back to main menu
      return processUSSDMenu(db, { ...session, current_step: 'main_menu' }, '', parent);
    }
  }

  // Handle results and attendance back buttons
  if ((step === 'results_view' || step === 'attendance_view') && text.endsWith(String(sessionData.results?.length + 1 || sessionData.attendance?.length + 1))) {
    return {
      message: `CON Student: ${sessionData.selectedStudent.name} (${sessionData.selectedStudent.class_name || 'No Class'})
1. View Results
2. View Attendance
3. Back to Main Menu`,
      nextStep: 'student_menu',
      sessionData: { selectedStudent: sessionData.selectedStudent }
    };
  }

  // Default fallback
  return {
    message: 'END Invalid selection. Please try again by dialing *384*57472#.',
    nextStep: 'main_menu',
    sessionData: {}
  };
}
