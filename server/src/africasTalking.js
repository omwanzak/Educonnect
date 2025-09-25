const AfricasTalking = require('africastalking')

function initAfricasTalking() {
  const { AT_API_KEY, AT_USERNAME, NODE_ENV } = process.env
  
  if (!AT_API_KEY || !AT_USERNAME) {
    console.warn('[AfricaTalking] Missing AT_API_KEY or AT_USERNAME. SMS will be simulated.')
    return null
  }

  // Check if we're in sandbox mode
  const isSandbox = AT_USERNAME === 'sandbox'
  const environment = NODE_ENV === 'production' ? 'PRODUCTION' : 'DEVELOPMENT'
  const mode = isSandbox ? 'SANDBOX' : 'LIVE'
  
  console.log(`[AfricaTalking] Initializing in ${mode} mode (${environment} environment)`)
  
  if (isSandbox && NODE_ENV === 'production') {
    console.warn('[AfricaTalking] WARNING: Using sandbox credentials in production environment!')
  }
  
  if (!isSandbox) {
    console.log('[AfricaTalking] ✅ LIVE SMS ENABLED - Real SMS messages will be sent!')
  }

  return AfricasTalking({ 
    apiKey: AT_API_KEY, 
    username: AT_USERNAME 
  })
}

module.exports = { initAfricasTalking }
