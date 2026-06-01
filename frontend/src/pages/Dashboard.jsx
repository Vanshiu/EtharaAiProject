import React, { useState, useEffect } from 'react';
import { dashboardService, getErrorMessage } from '../services/api';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardService.getSummary()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err));
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="fade-in" style={{ padding: '2rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading Dashboard Analytics...</p>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <header className="page-header">
        <div className="page-title">
          <h1>Overview Dashboard</h1>
          <p>Real-time system metrics and catalog health</p>
        </div>
      </header>

      {/* Local Alert Notification Banner */}
      {error && (
        <div className="alert alert-danger" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.2rem' }}>&times;</button>
        </div>
      )}

      {/* KPI Cards */}
      {data && (
        <>
          <section className="metrics-grid">
            <div className="glass-card metric-card">
              <div className="metric-header">
                <span>Unique Products</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                </svg>
              </div>
              <div className="metric-value">{data.total_products}</div>
              <div className="metric-indicator positive">
                <span>✓ Catalog items</span>
              </div>
            </div>

            <div className="glass-card metric-card">
              <div className="metric-header">
                <span>Registered Customers</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                </svg>
              </div>
              <div className="metric-value">{data.total_customers}</div>
              <div className="metric-indicator positive">
                <span>✓ Active directory</span>
              </div>
            </div>

            <div className="glass-card metric-card">
              <div className="metric-header">
                <span>Total Orders</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1"></circle>
                  <circle cx="20" cy="21" r="1"></circle>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
              </div>
              <div className="metric-value">{data.total_orders}</div>
              <div className="metric-indicator positive">
                <span>✓ Recorded purchases</span>
              </div>
            </div>

            <div className="glass-card metric-card">
              <div className="metric-header">
                <span>Stock Warnings</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <div className="metric-value">{data.low_stock_products.length}</div>
              <div className="metric-indicator negative">
                <span>Items with &lt; 10 units</span>
              </div>
            </div>
          </section>

          {/* Grid Layout: CSS Chart and Stock Warnings List */}
          <section className="dashboard-grid" style={{ marginTop: '2rem' }}>
            {/* Simple CSS-based bar indicators */}
            <div className="glass-card">
              <h3 style={{ marginBottom: '1.5rem', fontSize: '1.1rem', fontWeight: 600 }}>Lowest Inventory Levels</h3>
              {data.low_stock_products.length === 0 ? (
                <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>All products have healthy stock counts (&gt;= 10 units).</p>
                </div>
              ) : (
                <div className="chart-container">
                  {data.low_stock_products.slice(0, 5).map((item) => {
                    const heightPct = Math.max((item.quantity / 10) * 100, 8); // scale relative to 10 max warning limit
                    return (
                      <div key={item.id} className="chart-bar-wrapper">
                        <span className="chart-value">{item.quantity}</span>
                        <div 
                          className="chart-bar" 
                          style={{ 
                            height: `${heightPct}%`,
                            background: item.quantity === 0 ? 'var(--gradient-danger)' : 'var(--gradient-primary)'
                          }}
                        ></div>
                        <span className="chart-label" title={item.name}>{item.sku}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Detailed Low Stock Alert section */}
            <div className="glass-card">
              <h3 style={{ marginBottom: '1.25rem', fontSize: '1.1rem', fontWeight: 600 }}>Low Stock Warnings List</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '240px', overflowY: 'auto' }}>
                {data.low_stock_products.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No active stock warning alerts.</p>
                ) : (
                  data.low_stock_products.map((item) => (
                    <div 
                      key={item.id} 
                      style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '0.75rem 1rem',
                        background: 'rgba(255,255,255,0.02)',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>SKU: {item.sku}</div>
                      </div>
                      <span className={`badge ${item.quantity === 0 ? 'badge-cancelled' : 'badge-pending'}`}>
                        {item.quantity === 0 ? 'Out of stock' : `${item.quantity} units`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Dashboard;
