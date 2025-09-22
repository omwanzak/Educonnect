// Simple test script to verify voice API endpoint
const fetch = require('node-fetch');

const API_BASE = 'http://localhost:5000';

async function testVoiceAPI() {
  console.log('Testing Voice API endpoint...');
  
  try {
    const response = await fetch(`${API_BASE}/api/messages/send-voice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        teacher_id: 1,
        content: 'Hello, this is a test voice message from EduFam system.',
        class_id: 1
      })
    });

    const result = await response.json();
    console.log('Voice API Response:', result);
    
    if (response.ok) {
      console.log('✅ Voice API endpoint is working!');
      console.log('Message ID:', result.message_id);
      console.log('Recipients:', result.recipients);
      console.log('Message Type:', result.message_type);
    } else {
      console.log('❌ Voice API failed:', result.error);
    }
  } catch (error) {
    console.log('❌ Error testing Voice API:', error.message);
  }
}

testVoiceAPI();