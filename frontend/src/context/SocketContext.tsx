'use client';

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: WebSocket | null;
  isConnected: boolean;
  addListener: (type: string, cb: (payload: any) => void) => () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080/ws';

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  
  // Keep track of callbacks by message type
  const listenersRef = useRef<{ [type: string]: Set<(payload: any) => void> }>({});

  const addListener = (type: string, cb: (payload: any) => void) => {
    if (!listenersRef.current[type]) {
      listenersRef.current[type] = new Set();
    }
    listenersRef.current[type].add(cb);
    
    // Return unsubscribe function
    return () => {
      listenersRef.current[type]?.delete(cb);
    };
  };

  useEffect(() => {
    if (!token || !user) {
      if (socketRef.current) {
        socketRef.current.close();
      }
      setIsConnected(false);
      return;
    }

    let reconnectTimer: NodeJS.Timeout;
    
    const connect = () => {
      const wsUrl = `${WS_BASE}?token=${token}`;
      console.log('Connecting to WebSocket...');
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket Connected');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type && listenersRef.current[data.type]) {
            listenersRef.current[data.type].forEach((cb) => cb(data.payload));
          }
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };

      ws.onclose = (event) => {
        console.log('WebSocket Disconnected:', event.reason);
        setIsConnected(false);
        // Attempt reconnect after 5 seconds if authenticated
        reconnectTimer = setTimeout(() => {
          if (token && localStorage.getItem('token')) {
            connect();
          }
        }, 5000);
      };

      ws.onerror = (err) => {
        console.error('WebSocket Error:', err);
      };
    };

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [token, user]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, isConnected, addListener }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
