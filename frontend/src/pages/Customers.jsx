import React, { useState, useEffect } from 'react';
import { customerService, getErrorMessage } from '../services/api';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Local Notifications State
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal Dialog Form States
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: ''
  });

  const fetchCustomers = () => {
    setLoading(true);
    customerService.getAll()
      .then((res) => {
        setCustomers(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err));
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleOpenCreate = () => {
    setError('');
    setSuccess('');
    setFormData({
      full_name: '',
      email: '',
      phone: '',
      address: ''
    });
    setModalOpen(true);
  };

  const handleDelete = (id, name) => {
    setError('');
    setSuccess('');
    if (window.confirm(`Are you sure you want to delete customer "${name}"?`)) {
      customerService.delete(id)
        .then(() => {
          setSuccess('Customer deleted successfully.');
          fetchCustomers();
        })
        .catch((err) => {
          setError(getErrorMessage(err));
        });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Field parameters check
    if (!formData.full_name || !formData.email) {
      setError('Full Name and Email are required.');
      return;
    }

    if (!formData.email.includes('@') || !formData.email.includes('.')) {
      setError('Please provide a valid email format.');
      return;
    }

    const payload = {
      full_name: formData.full_name,
      email: formData.email,
      phone: formData.phone || null,
      address: formData.address || null
    };

    customerService.create(payload)
      .then(() => {
        setSuccess('Customer registered successfully.');
        setModalOpen(false);
        fetchCustomers();
      })
      .catch((err) => {
        setError(getErrorMessage(err));
      });
  };

  const filteredCustomers = customers.filter(customer =>
    customer.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fade-in">
      <header className="page-header">
        <div className="page-title">
          <h1>Customer Directory</h1>
          <p>Register new clients, edit email directories, and view contacts</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          Add Customer
        </button>
      </header>

      {/* Local Notification Banners */}
      {error && (
        <div className="alert alert-danger" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.2rem' }}>&times;</button>
        </div>
      )}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{success}</span>
          <button onClick={() => setSuccess('')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.2rem' }}>&times;</button>
        </div>
      )}

      {/* Filter panel */}
      <section className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            className="form-control"
            placeholder="Search by full name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ maxWidth: '400px' }}
          />
        </div>
      </section>

      {/* Table Grid Panel */}
      <section className="glass-card">
        {loading ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '1rem' }}>Loading customer list...</p>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Client ID</th>
                  <th>Full Name</th>
                  <th>Email Address</th>
                  <th>Phone Number</th>
                  <th>Shipping Address</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                      {searchTerm ? 'No customers match search criteria.' : 'No customers registered yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>#{customer.id}</td>
                      <td style={{ fontWeight: 500 }}>{customer.full_name}</td>
                      <td style={{ fontWeight: 500, color: 'var(--accent-cyan)' }}>{customer.email}</td>
                      <td>{customer.phone || '-'}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {customer.address || '-'}
                      </td>
                      <td>
                        <div className="actions-cell" style={{ justifyContent: 'flex-end' }}>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(customer.id, customer.full_name)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Registration Modal Form */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="glass-card modal-content">
            <div className="modal-header">
              <h2>Register New Customer</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. John Doe"
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address (Must be unique)</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="e.g. john.doe@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. +1 (555) 019-2834"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Shipping Address</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Street, City, State, ZIP..."
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Register Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
