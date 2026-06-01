import React, { createContext, useContext, useState, useCallback } from 'react';

const AlertContext = createContext(null);

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};

export const AlertProvider = ({ children }) => {
  const [alerts, setAlerts] = useState([]);

  const showAlert = useCallback((message, type = 'success', duration = 4000) => {
    const id = Date.now();
    setAlerts((prev) => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setAlerts((prev) => prev.filter((alert) => alert.id !== id));
    }, duration);
  }, []);

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
      <div className="alert-container">
        {alerts.map((alert) => (
          <div key={alert.id} className={`alert alert-${alert.type}`}>
            <span>
              {alert.type === 'success' && '✓ '}
              {alert.type === 'error' && '✗ '}
              {alert.type === 'warning' && '⚠ '}
            </span>
            <span>{alert.message}</span>
          </div>
        ))}
      </div>
    </AlertContext.Provider>
  );
};
export default AlertProvider;
