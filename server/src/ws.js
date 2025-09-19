const { WebSocketServer } = require('ws')

module.exports = function setup(server) {
  const wss = new WebSocketServer({ server })

  function broadcast(msg) {
    const data = JSON.stringify(msg)
    wss.clients.forEach(client => {
      if (client.readyState === 1) client.send(data)
    })
  }

  function setupWs() {
    wss.on('connection', (ws) => {
      ws.send(JSON.stringify({ type: 'welcome', payload: 'connected' }))
    })
  }

  setupWs()

  return { setupWs, broadcast }
}
