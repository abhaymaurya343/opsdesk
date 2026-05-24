'use client';

import React, { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { Bell, X } from 'lucide-react';

interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warn';
}

const ToastContainer: React.FC = () => {
  const { addListener } = useSocket();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    // Listen for WebSocket NOTIFICATION alerts
    const unsubscribe = addListener('NOTIFICATION', (payload: any) => {
      const newToast: ToastMessage = {
        id: Math.random().toString(36).substring(2, 9),
        message: payload.message || 'New updates received.',
        type: 'info',
      };
      
      setToasts((prev) => [...prev, newToast]);
      
      // Auto dismiss after 5s
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 5000);
    });

    return () => {
      unsubscribe();
    };
  }, [addListener]);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex max-w-sm flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex w-full animate-slide-in items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/90 p-4 shadow-lg shadow-indigo-950/20 backdrop-blur-md transition-all duration-300 hover:border-indigo-500/30"
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-400">
            <Bell size={14} className="animate-bounce" />
          </div>
          <div className="flex-1 text-sm font-medium text-slate-200">
            {toast.message}
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-slate-400 hover:text-slate-200"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
