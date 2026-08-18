import React, { useState, useEffect, useRef, useCallback } from 'react';

const MAX_RECONNECT_DELAY = 10000; // Cap at 10 seconds


export default function LiveFeedEngine() {
  const [connectionStatus, setConnectionStatus] = useState('CONNECTING'); 
  const [messageLog, setMessageLog] = useState([]);
  const [inputMessage, setInputMessage] = useState('');

  const wsRef = useRef(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimeoutRef = useRef(null);

 
  const connectWebSocket = useCallback(() => {
    setConnectionStatus('Connection Lost. Attempting to reconnect...');
    
    const ws = new WebSocket('wss://ws.postman-echo.com/raw');
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('CONNECTED');
      reconnectAttemptRef.current = 0; 
    };

    ws.onmessage = (event) => {
      try {
        const newMsg = event.data;
      
        setMessageLog((prev) => [...prev, newMsg]);
      } catch (err) {
        console.error('Error parsing WebSocket message:', err);
      }
    };

    ws.onerror = (error) => {
  
      console.error('WebSocket Error encountered:', error);
    };

    ws.onclose = () => {
      setConnectionStatus('DISCONNECTED');

      
      const delay = Math.min(
        1000 * Math.pow(2, reconnectAttemptRef.current),
        MAX_RECONNECT_DELAY
      );

      reconnectAttemptRef.current += 1;

      
      reconnectTimeoutRef.current = setTimeout(() => {
        connectWebSocket();
      }, delay);
    };
  }, []);

  
  useEffect(() => {
    connectWebSocket();

    
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        
        wsRef.current.onclose = null; 
        wsRef.current.close();
      }
    };
  }, [connectWebSocket]);

  
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || connectionStatus !== 'CONNECTED') return;

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(inputMessage);
      setInputMessage('');
    }
  };

  const isInputInvalid = !inputMessage.trim();

  return (
    <div style={styles.container}>
      
      {connectionStatus === 'DISCONNECTED' && (
        <div style={styles.toastBanner}>
           Connection Lost. Attempting to reconnect...
        </div>
      )}

      
      <header style={styles.header}>
        <h2>Real-Time Communication Portal</h2>
        <div style={styles.statusBadge}>
          Status: <strong>{connectionStatus}</strong>
          {connectionStatus === 'CONNECTING' && (
            <span style={styles.spinner} title="Connecting..." />
          )}
        </div>
      </header>

      
      <main style={styles.feedBox}>
        
        {connectionStatus === 'CONNECTING' && messageLog.length === 0 ? (
          <div style={styles.loadingState}>
            <div style={styles.largeSpinner} />
            <p>Connecting to live stream...</p>
          </div>
        ) : messageLog.length === 0 ? (
          
          <div style={styles.emptyState}>
            <h3>No Messages Yet</h3>
            <p>Send a message , start messesing...</p>
          </div>
        ) : (
          /* Feed Messages */
          <ul style={styles.messageList}>
            {messageLog.map((msg, idx) => (
              <li key={idx} style={styles.messageItem}>
                
                <span style={styles.msgText}>{msg}</span>
              </li>
            ))}
          </ul>
        )}
      </main>

      {/* Input Controls */}
      <form onSubmit={handleSendMessage} style={styles.form}>
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder={
            connectionStatus === 'CONNECTED'
              ? 'Type a message...'
              : 'Waiting for connection...'
          }
          disabled={connectionStatus !== 'CONNECTED'}
          style={styles.input}
        />
        <button
          type="submit"
          disabled={isInputInvalid || connectionStatus !== 'CONNECTED'}
          style={{
            ...styles.button,
            opacity: isInputInvalid || connectionStatus !== 'CONNECTED' ? 0.5 : 1,
            cursor:
              isInputInvalid || connectionStatus !== 'CONNECTED'
                ? 'not-allowed'
                : 'pointer',
          }}
        >
          Send
        </button>
      </form>
    </div>
  );
}

// Inline Styles for self-contained demonstration
const styles = {
  container: {
    maxWidth: '600px',
    margin: '20px auto',
    padding: '20px',
    fontFamily: 'sans-serif',
    border: '1px solid #ccc',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  toastBanner: {
    backgroundColor: '#fff3cd',
    color: '#856404',
    padding: '10px 15px',
    borderRadius: '4px',
    marginBottom: '15px',
    border: '1px solid #ffeeba',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #eee',
    paddingBottom: '10px',
  },
  statusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  feedBox: {
    height: '300px',
    overflowY: 'auto',
    border: '1px solid #e0e0e0',
    borderRadius: '4px',
    margin: '15px 0',
    padding: '10px',
    backgroundColor: '#f9f9f9',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#666',
  },
  emptyIcon: {
    fontSize: '48px',
    marginBottom: '10px',
  },
  loadingState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#555',
  },
  messageList: {
    listStyleType: 'none',
    padding: 0,
    margin: 0,
  },
  messageItem: {
    padding: '8px 12px',
    backgroundColor: '#fff',
    borderRadius: '4px',
    marginBottom: '8px',
    border: '1px solid #eee',
    display: 'flex',
    gap: '10px',
  },
  msgTime: {
    color: '#888',
    fontSize: '0.85em',
  },
  msgText: {
    wordBreak: 'break-word',
  },
  form: {
    display: 'flex',
    gap: '10px',
  },
  input: {
    flex: 1,
    padding: '10px',
    borderRadius: '4px',
    border: '1px solid #ccc',
  },
  button: {
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    fontWeight: 'bold',
  },
  spinner: {
    width: '12px',
    height: '12px',
    border: '2px solid #ccc',
    borderTopColor: '#007bff',
    borderRadius: '50%',
    display: 'inline-block',
    animation: 'spin 1s linear infinite',
  },
  largeSpinner: {
    width: '28px',
    height: '28px',
    border: '3px solid #ccc',
    borderTopColor: '#007bff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '10px',
  },
};

// Keyframe animation for spinners
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.type = 'text/css';
  styleSheet.innerText = `@keyframes spin { to { transform: rotate(360deg); } }`;
  document.head.appendChild(styleSheet);
}



