const AfricasTalking = require('africastalking')

function initAfricasTalking() {
  const { AT_API_KEY, AT_USERNAME } = process.env
  if (!AT_API_KEY || !AT_USERNAME) {
    console.warn('[AfricaTalking] Missing AT_API_KEY or AT_USERNAME. SMS will be simulated.')
    return null
  }
  return AfricasTalking({ apiKey: AT_API_KEY, username: AT_USERNAME })
}

module.exports = { initAfricasTalking }
