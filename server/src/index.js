const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const http = require('http')

const { getDb } = require('./db')
const { initAfricasTalking } = require('./africasTalking')

dotenv.config()

const app = express()
app.use(cors({ origin: true, credentials: true }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Root route
app.get('/', (req, res) => {
  res.json({
    name: 'EduFam API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      ussd: '/api/ussd/school-services',
      messages: '/api/messages',
      parents: '/api/parents',
      classes: '/api/classes'
    }
  })
})

// Health
app.get('/health', (req, res) => res.json({ ok: true }))

// Database
const db = getDb()

// Africa's Talking
const AT = initAfricasTalking()

// WebSocket
const server = http.createServer(app)
const { setupWs, broadcast } = require('./ws')(server)

// Routes
app.use('/api', require('./routes/teachers')(db))
app.use('/api', require('./routes/parents')(db))
app.use('/api', require('./routes/messages')(db, AT, broadcast))
app.use('/api', require('./routes/ussd')(db, broadcast))
app.use('/api', require('./routes/ussd-school')(db, broadcast))
app.use('/api', require('./routes/analytics')(db))
app.use('/api', require('./routes/classes')(db))
app.use('/api', require('./routes/templates')(db))
app.use('/api', require('./routes/test')(db))

const PORT = process.env.PORT || 5008
server.listen(PORT, () => {
  console.log(`EduFam server listening on :${PORT}`)
})
