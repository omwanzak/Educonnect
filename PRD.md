# EduFam - Product Requirements Document & Agent Instructions

## 🎯 Project Overview
**Product Name:** EduFam - Parent-Teacher Communication Bridge
**Goal:** Build a hackathon-winning EdTech solution that enables seamless communication between teachers and parents using SMS, USSD, and Voice APIs through Africa's Talking infrastructure.

**Target Users:** 
- Primary: Teachers sending updates to parents
- Secondary: Parents receiving and responding to school communications

## 🛠 Technical Stack Requirements

### **Frontend**
- **Framework:** React 18+ with Vite
- **Styling:** Tailwind CSS v4
- **Design Theme:** School-friendly monochromatic design (see Design System below)
- **State Management:** React useState/useContext (keep it simple)
- **Real-time Updates:** WebSocket for live dashboard updates
- **Charts:** Chart.js or Recharts for analytics

### **Backend**
- **Framework:** Express.js (simple, lightweight)
- **Database:** SQLite (file-based, no setup needed)
- **APIs:** Africa's Talking SDK (official npm package)
- **Architecture:** RESTful APIs with clear separation for future migration

### **Infrastructure**
- **Containerization:** Docker Compose for development
- **Deployment:** GitHub Actions CI/CD
- **Environment:** Single project structure (monorepo style)

### **Project Structure**
```
edufam/
├── client/          # React + Vite frontend
├── server/          # Express backend
├── docker-compose.yml
├── .github/workflows/
└── README.md
```

## 🎨 Design System & Theme

### **Monochromatic School-Friendly Theme**
**Primary Color Palette:** Deep Educational Blue
- **Primary:** `#1e3a8a` (Blue-900) - Trust, professionalism, academic authority
- **Primary Light:** `#3b82f6` (Blue-500) - Interactive elements, links
- **Primary Dark:** `#1e293b` (Slate-800) - Headers, important text

**Supporting Neutrals:**
- **Background:** `#f8fafc` (Slate-50) - Clean, paper-like feel
- **Cards/Panels:** `#ffffff` (White) - Content areas, forms
- **Borders:** `#e2e8f0` (Slate-200) - Subtle divisions
- **Muted Text:** `#64748b` (Slate-500) - Secondary information
- **Dark Text:** `#0f172a` (Slate-900) - Primary text, high contrast

**Accent Colors (Minimal Use):**
- **Success:** `#10b981` (Emerald-500) - Message sent, parent responded
- **Warning:** `#f59e0b` (Amber-500) - Pending responses, notifications
- **Error:** `#ef4444` (Red-500) - Failed messages, alerts

### **Typography Scale**
- **Headers:** Font family system default, weights 600-700
- **Body:** Font family system default, weight 400
- **Labels:** Font family system default, weight 500
- **Size Scale:** Use Tailwind's default scale (text-sm, text-base, text-lg, etc.)

### **Design Principles**
1. **Academic Professional:** Clean, trustworthy, no-nonsense interface
2. **High Contrast:** Ensure accessibility for teachers of all ages
3. **Minimal Distractions:** Focus on functionality over decoration
4. **Consistent Spacing:** Use Tailwind's spacing scale consistently
5. **Paper-Like Feel:** Subtle shadows, clean whites, organized layouts

### **Component Styling Guidelines**
```css
/* Example Tailwind classes to use consistently */
.primary-button: bg-blue-900 hover:bg-blue-800 text-white
.secondary-button: bg-white border-blue-900 text-blue-900 hover:bg-blue-50
.card: bg-white rounded-lg shadow-sm border border-slate-200
.input: border-slate-300 focus:border-blue-500 focus:ring-blue-500
.header: bg-blue-900 text-white
.sidebar: bg-slate-50 border-r border-slate-200
```

## 📋 Development Checklist

### **Phase 1: Project Setup**
- [x] Initialize project with proper folder structure
- [x] Set up Vite + React in `client/` directory
- [x] Configure Tailwind CSS v4
- [x] Set up Express server in `server/` directory
- [x] Install Africa's Talking SDK (`africastalking` npm package)
- [x] Create Docker Compose configuration
- [x] Set up environment variables structure (.env files)
- [x] Initialize SQLite database with basic schema
- [x] Create GitHub Actions workflow file

### **Phase 2: Backend Core Features**
- [x] Create database models (Teachers, Parents, Messages, Responses)
- [x] Set up Africa's Talking SDK configuration
- [x] Implement SMS sending API endpoint (`POST /api/messages/send`)
- [x] Implement SMS webhook for incoming messages (`POST /api/messages/webhook`)
- [x] Implement USSD callback handling (`POST /api/ussd/callback`)
- [x] Create basic CRUD operations for teachers and parents
- [x] Set up WebSocket server for real-time updates
- [x] Add simple error handling and logging

### **Phase 3: Frontend Dashboard**
- [x] Create teacher login/dashboard layout using school theme colors
- [x] Build message composition form with professional blue styling
- [x] Implement parent management interface with clean card layouts
- [x] Create real-time responses display with status color coding
- [x] Add basic analytics charts using monochromatic blue palette
- [x] Implement WebSocket client for live updates
- [x] Add responsive design for mobile devices (maintain theme)
- [x] Create simple parent simulation interface (for demo)
- [x] Apply consistent spacing and typography throughout
- [x] Ensure high contrast accessibility standards

### **Phase 4: Africa's Talking Integration**
- [x] Test SMS sending functionality
- [x] Test SMS receiving and response parsing
- [x] Implement USSD menu system (basic interactions)
- [ ] Add Voice notification capability (optional)
- [x] Test webhook endpoints with ngrok/local tunneling
- [ ] Implement automatic retry logic for failed messages
- [x] Add message delivery status tracking

### **Phase 5: Demo-Ready Features**
- [ ] Create seed data for demo (sample teachers, parents, messages)
- [ ] Build parent simulator for live demo
- [ ] Add multi-language support (English + one local language)
- [ ] Implement message templates (homework, fees, announcements)
- [ ] Create admin dashboard with usage statistics
- [ ] Add export functionality for reports
- [ ] Test all features end-to-end

### **Phase 6: Deployment & Polish**
- [ ] Configure Docker Compose for production
- [ ] Set up GitHub Actions deployment pipeline
- [ ] Test deployment process
- [ ] Create comprehensive README with setup instructions
- [ ] Prepare demo data and scripts
- [ ] Document API endpoints
- [ ] Final testing on live Africa's Talking sandbox

### **Phase 7: CX-Driven Refinements**
- [x] **BE:** Add `classes`, `class_parents`, and `message_templates` tables to DB schema
- [x] **BE:** Create APIs for class management (CRUD)
- [x] **BE:** Create APIs for assigning/removing parents from classes
- [x] **BE:** Create APIs for message template management (CRUD)
- [x] **BE:** Refactor messaging API to target classes or individual parents
- [x] **FE:** Create UI for class management
- [x] **FE:** Update parent management UI to include class assignment
- [x] **FE:** Enhance messaging UI to select class/parent and use templates
- [x] **FE:** Refine dashboard navigation for a class-centric workflow
- [x] **FE:** Create UI for message template management (CRUD)

## 🏗 Architecture Requirements

### **Database Schema (SQLite)**
```sql
-- Teachers table
CREATE TABLE teachers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  school_name TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Parents table
CREATE TABLE parents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  language_preference TEXT DEFAULT 'en',
  preferred_channel TEXT DEFAULT 'sms',
  teacher_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);

-- Messages table
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER,
  content TEXT NOT NULL,
  message_type TEXT,
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);

-- Responses table
CREATE TABLE responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id INTEGER,
  parent_id INTEGER,
  response_text TEXT,
  response_type TEXT,
  received_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (message_id) REFERENCES messages(id),
  FOREIGN KEY (parent_id) REFERENCES parents(id)
);
```

### **Key API Endpoints**
```
POST /api/teachers/register - Register new teacher
GET /api/teachers/:id/parents - Get teacher's parents list
POST /api/parents - Add new parent
POST /api/messages/send - Send SMS broadcast
POST /api/messages/webhook - Africa's Talking SMS webhook
POST /api/ussd/callback - USSD interaction callback
GET /api/analytics/:teacherId - Get engagement analytics
```

### **Africa's Talking Integration**
- Use official `africastalking` npm package
- Configure with sandbox credentials initially
- Implement webhook handling for SMS responses
- Use USSD for quick parent interactions
- Add Voice calls for critical notifications (optional)

## 🎯 Development Rules & Guidelines

### **UI/UX Design Requirements**
1. **Monochromatic Consistency:** Stick to the blue-based color palette
2. **School-Appropriate Interface:** Professional, trustworthy, accessible
3. **Clean Information Hierarchy:** Use typography and spacing to guide users
4. **Accessibility First:** High contrast ratios, clear labels, logical tab order
5. **Mobile-First Responsive:** Teachers use phones frequently
6. **Visual Feedback:** Clear success/error states using defined accent colors

### **Component Design Specifications**
```jsx
// Dashboard Header
<header className="bg-blue-900 text-white px-6 py-4 shadow-sm">
  <h1 className="text-xl font-semibold">EduFam Teacher Dashboard</h1>
</header>

// Message Card
<div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
  <h3 className="text-lg font-medium text-slate-900 mb-4">Send Message</h3>
  {/* Form content */}
</div>

// Status Indicators
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium">
  {/* Success: bg-emerald-100 text-emerald-800 */}
  {/* Warning: bg-amber-100 text-amber-800 */}
  {/* Default: bg-slate-100 text-slate-800 */}
</span>

// Primary Button
<button className="bg-blue-900 hover:bg-blue-800 text-white font-medium py-2 px-4 rounded-md transition-colors">
  Send Message
</button>
```
1. Keep backend API routes modular and exportable
2. Use consistent error handling across all endpoints
3. Implement proper CORS configuration for frontend-backend communication
4. Use environment variables for all sensitive configurations
5. Structure frontend components logically (components/, pages/, hooks/)

### **Africa's Talking Best Practices**
1. Always handle webhook authentication
2. Implement proper retry logic for failed messages
3. Use message delivery reports to track success
4. Optimize message costs (SMS vs USSD preferences)
5. Handle network timeouts gracefully

### **Development Workflow**
1. Work in small, testable increments
2. **IMPORTANT:** Tick each checklist item as COMPLETED when finished
3. Test each feature immediately after implementation
4. Use meaningful git commits for each completed task
5. Document any API changes or new endpoints

### **Docker Configuration**
```yaml
# docker-compose.yml structure needed
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"    # Frontend
      - "5000:5000"    # Backend
    environment:
      - NODE_ENV=development
    volumes:
      - .:/app
      - /app/node_modules
```

### **Deployment Strategy**
- GitHub Actions should build and deploy automatically
- Use simple deployment targets (Heroku, Railway, or similar)
- Environment variables managed through deployment platform
- No complex infrastructure needed for hackathon demo

## 🚀 Success Criteria

### **Technical Requirements**
- [ ] Application runs successfully in Docker
- [ ] Frontend and backend communicate properly
- [ ] Africa's Talking SMS integration works end-to-end
- [ ] Real-time dashboard updates function correctly
- [ ] Basic analytics display properly
- [ ] Application deploys via GitHub Actions

### **Demo Requirements**
- [ ] Can send SMS to real phone numbers
- [ ] Parents can respond and see updates in dashboard
- [ ] USSD interaction works (if implemented)
- [ ] Analytics show meaningful data
- [ ] Application is responsive and professional-looking
- [ ] **Design consistency maintained throughout all screens**
- [ ] **School-appropriate professional appearance**
- [ ] **Monochromatic theme properly implemented**

### **Documentation Requirements**
- [ ] README explains setup and usage
- [ ] Environment variables documented
- [ ] API endpoints documented
- [ ] Demo script prepared for hackathon presentation

## 💡 Agent Instructions

**Task Completion Protocol:**
1. Read each checklist item carefully
2. Implement the feature/task completely
3. Test the implementation
4. Mark the item as ✅ **COMPLETED** when finished
5. Move to the next item in sequence

**Code Quality Expectations:**
- Write clean, readable code with comments
- Use consistent naming conventions
- Handle errors gracefully with user-friendly messages
- Keep API responses consistent in format
- Make the UI intuitive for non-technical users (teachers)
- **Maintain design system consistency across all components**
- **Use only approved colors from the monochromatic palette**
- **Ensure all UI elements follow school-appropriate design principles**

**Priority Order:**
1. Complete Phase 1 (Setup) entirely before moving to Phase 2
2. Focus on core SMS functionality before advanced features
3. Ensure basic demo works before adding polish features
4. Test Africa's Talking integration early and often

**Communication:**
- Report any blockers or unclear requirements immediately
- Suggest improvements if you see opportunities
- Ask for clarification on Africa's Talking API specifics if needed

## 📱 Africa's Talking SDK Quick Reference
```javascript
// Basic SDK setup
const AfricasTalking = require('africastalking')({
    apiKey: process.env.AT_API_KEY,
    username: process.env.AT_USERNAME,
});

// Send SMS
const sms = AfricasTalking.SMS;
await sms.send({
    to: ['+254712345678'],
    message: 'Hello from EduFam!'
});

// USSD callback handling
app.post('/ussd', (req, res) => {
    const { sessionId, serviceCode, phoneNumber, text } = req.body;
    // Handle USSD logic
    res.set('Content-Type', 'text/plain');
    res.send('END Thank you for using EduFam');
});
```

**Ready to start building EduFam! Begin with Phase 1 setup and tick off each completed item. Let's create a hackathon winner! 🏆**