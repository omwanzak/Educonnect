import React, { useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

export default function EnhancedUSSDSimulator() {
  const [phoneNumber, setPhoneNumber] = useState('+254701234567');
  const [ussdCode, setUssdCode] = useState('*384*57472#');
  const [sessionText, setSessionText] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const sendUSSDRequest = async (inputText = '') => {
    setLoading(true);
    
    const currentText = inputText !== undefined ? inputText : sessionText;
    
    try {
      const endpoint = '/api/ussd/school-services'; // Always use school services endpoint
      
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber,
          text: currentText
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseText = await response.text();
      setResponse(responseText);
      
      // Add to history
      setHistory(prev => [...prev, {
        input: currentText || 'Initial dial',
        output: responseText,
        timestamp: new Date().toLocaleTimeString()
      }]);

    } catch (error) {
      console.error('USSD request failed:', error);
      setResponse(`ERROR: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickInput = (input) => {
    const newText = sessionText + input;
    setSessionText(newText);
    sendUSSDRequest(newText);
  };

  const resetSession = () => {
    setSessionText('');
    setResponse('');
    setHistory([]);
  };

  const dialUSSD = () => {
    resetSession();
    sendUSSDRequest('');
  };

  const isSessionActive = response && (response.startsWith('CON') || response.includes('CON'));

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">📱 USSD Simulator</h2>
        
        {/* Configuration */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full p-2 rounded-md border border-slate-300 focus:ring-2 focus:ring-blue-500"
              placeholder="+254xxxxxxxxx"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              USSD Code
            </label>
            <select
              value={ussdCode}
              onChange={(e) => setUssdCode(e.target.value)}
              className="w-full p-2 rounded-md border border-slate-300 focus:ring-2 focus:ring-blue-500"
            >
              <option value="*384*57472#">*384*57472# - School Services</option>
              <option value="*384*96#">*384*96# - SMS Reply</option>
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={dialUSSD}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
            >
              📞 Dial {ussdCode}
            </button>
          </div>
        </div>

        {/* Phone Screen Simulation */}
        <div className="bg-slate-900 rounded-2xl p-4 mx-auto max-w-sm">
          <div className="bg-green-500 text-white p-4 rounded-lg min-h-[300px] font-mono text-sm">
            <div className="flex items-center justify-between mb-2 text-xs">
              <span>📶 Safaricom</span>
              <span>{new Date().toLocaleTimeString()}</span>
            </div>
            
            <div className="border-t border-green-400 pt-2">
              {loading ? (
                <div className="text-center">⏳ Loading...</div>
              ) : response ? (
                <pre className="whitespace-pre-wrap text-green-100">{response}</pre>
              ) : (
                <div className="text-green-200 text-center">
                  Dial {ussdCode} to start
                </div>
              )}
            </div>
          </div>
          
          {/* Input Section */}
          {isSessionActive && (
            <div className="mt-4 space-y-2">
              <input
                type="text"
                value={sessionText}
                onChange={(e) => setSessionText(e.target.value)}
                className="w-full p-2 rounded border text-center font-mono"
                placeholder="Enter your choice..."
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    sendUSSDRequest();
                  }
                }}
              />
              
              {/* Quick Action Buttons */}
              <div className="grid grid-cols-4 gap-1">
                {['1', '2', '3', '0'].map(num => (
                  <button
                    key={num}
                    onClick={() => handleQuickInput(num)}
                    className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded text-sm font-mono"
                  >
                    {num}
                  </button>
                ))}
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => sendUSSDRequest()}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white p-2 rounded text-sm"
                >
                  Send
                </button>
                <button
                  onClick={resetSession}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white p-2 rounded text-sm"
                >
                  End Call
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Session History */}
        {history.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-medium text-slate-900 mb-3">Session History</h3>
            <div className="bg-slate-50 rounded-md p-4 max-h-60 overflow-y-auto">
              {history.map((entry, index) => (
                <div key={index} className="mb-3 pb-3 border-b border-slate-200 last:border-b-0">
                  <div className="text-xs text-slate-500 mb-1">{entry.timestamp}</div>
                  <div className="text-sm">
                    <strong>Input:</strong> <code className="bg-blue-100 px-1 rounded">{entry.input}</code>
                  </div>
                  <div className="text-sm mt-1">
                    <strong>Response:</strong>
                    <pre className="bg-slate-100 p-2 rounded mt-1 text-xs whitespace-pre-wrap">
                      {entry.output}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Service Information */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
          <h4 className="font-medium text-blue-900 mb-2">📋 Available Services</h4>
          <div className="text-sm text-blue-800 space-y-1">
            <div><strong>*384*57472#</strong> - EduFam School Services</div>
            <div className="ml-4">• View student results and grades</div>
            <div className="ml-4">• Check attendance records</div>
            <div className="ml-4">• View upcoming school events</div>
            <div className="ml-4">• Multi-student support for parents</div>
            <div className="ml-4">• Interactive menu navigation</div>
            <div className="mt-2"><strong>Note:</strong> Official USSD channel provided by Africa's Talking</div>
          </div>
        </div>
      </div>
    </div>
  );
}
