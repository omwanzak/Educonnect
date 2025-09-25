-- Create students table
CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    student_id TEXT UNIQUE NOT NULL, -- School student ID (e.g., "STD001")
    class_id INTEGER,
    parent_id INTEGER,
    date_of_birth DATE,
    admission_date DATE DEFAULT CURRENT_DATE,
    status TEXT DEFAULT 'active', -- active, inactive, graduated
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id),
    FOREIGN KEY (parent_id) REFERENCES parents(id)
);

-- Create school_events table
CREATE TABLE IF NOT EXISTS school_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    event_date DATE NOT NULL,
    event_time TIME,
    event_type TEXT DEFAULT 'general', -- general, academic, sports, meeting
    class_id INTEGER, -- NULL for school-wide events
    status TEXT DEFAULT 'upcoming', -- upcoming, ongoing, completed, cancelled
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id)
);

-- Create student_results table
CREATE TABLE IF NOT EXISTS student_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    exam_type TEXT NOT NULL, -- midterm, final, quiz, assignment
    score DECIMAL(5,2),
    max_score DECIMAL(5,2) DEFAULT 100,
    grade TEXT, -- A, B, C, D, E, F
    term TEXT, -- Term 1, Term 2, Term 3
    academic_year TEXT, -- 2024, 2025
    exam_date DATE,
    remarks TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id)
);

-- Create student_attendance table
CREATE TABLE IF NOT EXISTS student_attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    attendance_date DATE NOT NULL,
    status TEXT NOT NULL, -- present, absent, late, excused
    remarks TEXT,
    marked_by INTEGER, -- teacher who marked attendance
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id),
    FOREIGN KEY (marked_by) REFERENCES teachers(id),
    UNIQUE(student_id, attendance_date)
);

-- Create USSD sessions table to track multi-step interactions
CREATE TABLE IF NOT EXISTS ussd_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone_number TEXT NOT NULL,
    session_data TEXT, -- JSON data for current session state
    current_step TEXT, -- main_menu, student_search, student_menu, etc.
    selected_student_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (selected_student_id) REFERENCES students(id)
);

-- Insert sample students
INSERT OR IGNORE INTO students (name, student_id, class_id, parent_id, date_of_birth) VALUES
('John Doe', 'STD001', 1, 1, '2010-05-15'),
('Mary Smith', 'STD002', 1, 2, '2010-08-22'),
('Peter Johnson', 'STD003', 2, 3, '2011-03-10'),
('Grace Wanjiku', 'STD004', 1, 4, '2010-12-05'),
('David Kimani', 'STD005', 2, 5, '2011-07-18');

-- Insert sample school events
INSERT OR IGNORE INTO school_events (title, description, event_date, event_type, status) VALUES
('Sports Day', 'Annual school sports competition', '2025-10-15', 'sports', 'upcoming'),
('Parent-Teacher Conference', 'Meet with teachers to discuss student progress', '2025-10-20', 'meeting', 'upcoming'),
('Science Fair', 'Students showcase science projects', '2025-11-05', 'academic', 'upcoming'),
('Mid-Term Exams', 'Second term mid-term examinations', '2025-10-25', 'academic', 'upcoming'),
('Cultural Day', 'Celebrate diverse cultures in our community', '2025-11-15', 'general', 'upcoming');

-- Insert sample results
INSERT OR IGNORE INTO student_results (student_id, subject, exam_type, score, max_score, grade, term, academic_year, exam_date) VALUES
(1, 'Mathematics', 'midterm', 85.5, 100, 'A', 'Term 2', '2025', '2025-09-15'),
(1, 'English', 'midterm', 78.0, 100, 'B+', 'Term 2', '2025', '2025-09-15'),
(1, 'Science', 'midterm', 92.0, 100, 'A', 'Term 2', '2025', '2025-09-15'),
(2, 'Mathematics', 'midterm', 67.5, 100, 'B-', 'Term 2', '2025', '2025-09-15'),
(2, 'English', 'midterm', 73.0, 100, 'B', 'Term 2', '2025', '2025-09-15'),
(3, 'Mathematics', 'midterm', 58.0, 100, 'C+', 'Term 2', '2025', '2025-09-15');

-- Insert sample attendance (last 30 days)
INSERT OR IGNORE INTO student_attendance (student_id, attendance_date, status, marked_by) VALUES
(1, '2025-09-20', 'present', 1),
(1, '2025-09-21', 'present', 1),
(1, '2025-09-22', 'absent', 1),
(1, '2025-09-23', 'present', 1),
(1, '2025-09-24', 'present', 1),
(2, '2025-09-20', 'present', 1),
(2, '2025-09-21', 'late', 1),
(2, '2025-09-22', 'present', 1),
(2, '2025-09-23', 'present', 1),
(2, '2025-09-24', 'absent', 1);
