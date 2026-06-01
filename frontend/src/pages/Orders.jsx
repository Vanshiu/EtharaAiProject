import React, { useState, useEffect } from 'react';
import { orderService, productService, customerService, getErrorMessage } from '../services/api';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Local Notifications State
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // View state: 'list' or 'create'
  const [viewMode, setViewMode] = useState('list');

  // Modal Invoice Detail Panel States
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);

  // checkout Creator Form States
  const [orderCustomer, setOrderCustomer] = useState('');
  const [orderItems, setOrderItems] = useState([{ product_id: '', quantity: 1 }]);

  const fetchData = () => {
    setLoading(true);
    Promise.all([orderService.getAll(), productService.getAll(), customerService.getAll()])
      .then(([ordersRes, productsRes, customersRes]) => {
        setOrders(ordersRes);
        setProducts(productsRes);
        setCustomers(customersRes);
        setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err));
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenCreate = () => {
    setError('');
    setSuccess('');
    setOrderCustomer('');
    setOrderItems([{ product_id: '', quantity: 1 }]);
    setViewMode('create');
  };

  const handleCancelCreate = () => {
    setError('');
    setSuccess('');
    setViewMode('list');
  };

  const handleViewInvoice = (order) => {
    setError('');
    setSuccess('');
    setSelectedOrder(order);
    setInvoiceModalOpen(true);
  };

  const handleDeleteOrder = (id) => {
    setError('');
    setSuccess('');
    if (window.confirm(`Are you sure you want to delete order #ORD-${id}?`)) {
      orderService.delete(id)
        .then(() => {
          setSuccess('Order deleted successfully and stock replenished.');
          fetchData();
        })
        .catch((err) => {
          setError(getErrorMessage(err));
        });
    }
  };

  const handleAddItemRow = () => {
    setOrderItems([...orderItems, { product_id: '', quantity: 1 }]);
  };

  const handleRemoveItemRow = (index) => {
    const updated = orderItems.filter((_, idx) => idx !== index);
    setOrderItems(updated.length > 0 ? updated : [{ product_id: '', quantity: 1 }]);
  };

  const handleItemRowChange = (index, field, value) => {
    const updated = [...orderItems];
    updated[index][field] = value;
    setOrderItems(updated);
  };

  const calculateLiveTotal = () => {
    return orderItems.reduce((acc, item) => {
      const product = products.find(p => p.id === parseInt(item.product_id));
      if (product && !isNaN(item.quantity)) {
        return acc + (parseFloat(product.price) * parseInt(item.quantity));
      }
      return acc;
    }, 0);
  };

  const handleCreateOrderSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!orderCustomer) {
      setError('Please select a customer.');
      return;
    }

    const validItems = orderItems.filter(item => item.product_id && item.quantity > 0);
    if (validItems.length === 0) {
      setError('At least one valid item is required.');
      return;
    }

    // Client-side stock check validation
    for (const item of validItems) {
      const prod = products.find(p => p.id === parseInt(item.product_id));
      if (prod && prod.quantity < parseInt(item.quantity)) {
        setError(`Insufficient stock for product '${prod.name}'. Available: ${prod.quantity}.`);
        return;
      }
    }

    const payload = {
      customer_id: parseInt(orderCustomer),
      items: validItems.map(item => ({
        product_id: parseInt(item.product_id),
        quantity: parseInt(item.quantity)
      }))
    };

    orderService.create(payload)
      .then(() => {
        setSuccess('Order created successfully and stock deducted.');
        setViewMode('list');
        fetchData();
      })
      .catch((err) => {
        setError(getErrorMessage(err));
      });
  };

  if (loading) {
    return (
      <div className="fade-in" style={{ padding: '2rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading sales database details...</p>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {viewMode === 'list' ? (
        // ============================================
        // ORDER LIST VIEW
        // ============================================
        <>
          <header className="page-header">
            <div className="page-title">
              <h1>Orders Administration</h1>
              <p>Process customer checkouts, audit invoices, and view details</p>
            </div>
            <button className="btn btn-primary" onClick={handleOpenCreate}>
              New Order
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

          <section className="glass-card">
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Order Ref</th>
                    <th>Customer Name</th>
                    <th>Date Created</th>
                    <th>Total amount</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No order history registered in database.</td>
                    </tr>
                  ) : (
                    orders.map((order) => (
                      <tr key={order.id}>
                        <td style={{ fontWeight: 600 }}>#ORD-{order.id}</td>
                        <td style={{ fontWeight: 500 }}>{order.customer_name}</td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          {new Date(order.created_at).toLocaleString()}
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--accent-cyan)' }}>
                          ${parseFloat(order.total_amount).toFixed(2)}
                        </td>
                        <td>
                          <span className={`badge badge-pending`}>
                            {order.status}
                          </span>
                        </td>
                        <td>
                          <div className="actions-cell" style={{ justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleViewInvoice(order)}>
                              View Invoice
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteOrder(order.id)}>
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
          </section>
        </>
      ) : (
        // ============================================
        // ORDER CREATOR FORM VIEW
        // ============================================
        <>
          <header className="page-header">
            <div className="page-title">
              <h1>Place New Order</h1>
              <p>Configure purchase rows, verify stocks, and process checkout</p>
            </div>
            <button className="btn btn-secondary" onClick={handleCancelCreate}>
              Back to Orders
            </button>
          </header>

          {/* Local Notification Banners */}
          {error && (
            <div className="alert alert-danger" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{error}</span>
              <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.2rem' }}>&times;</button>
            </div>
          )}

          <form onSubmit={handleCreateOrderSubmit} className="fade-in">
            <div className="order-creation-layout">
              
              {/* Left Panel: Line Items list builder */}
              <div className="glass-card">
                <h3 style={{ marginBottom: '1.25rem', fontSize: '1.1rem', fontWeight: 600 }}>Select Order Items</h3>
                <div className="order-items-builder">
                  {orderItems.map((item, index) => {
                    const selectedProd = products.find(p => p.id === parseInt(item.product_id));
                    const itemSubtotal = selectedProd ? (parseFloat(selectedProd.price) * item.quantity) : 0;
                    
                    return (
                      <div key={index} className="order-item-row" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1rem' }}>
                        {/* Product Dropdown Selector */}
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.8rem' }}>Product Item</label>
                          <select 
                            className="form-control"
                            value={item.product_id}
                            onChange={(e) => handleItemRowChange(index, 'product_id', e.target.value)}
                            required
                          >
                            <option value="">Select product...</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id} disabled={p.quantity <= 0}>
                                {p.name} (SKU: {p.sku}) — ${parseFloat(p.price).toFixed(2)} [Stock: {p.quantity}]
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Quantity selector input */}
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.8rem' }}>Quantity</label>
                          <input 
                            type="number" 
                            className="form-control" 
                            min="1" 
                            value={item.quantity}
                            onChange={(e) => handleItemRowChange(index, 'quantity', parseInt(e.target.value) || 1)}
                            required
                          />
                        </div>

                        {/* Relative subtotal price indicator */}
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Subtotal</span>
                          <span style={{ fontWeight: 600 }}>
                            ${itemSubtotal.toFixed(2)}
                          </span>
                        </div>

                        {/* Remove item row button */}
                        <button 
                          type="button" 
                          className="btn btn-secondary btn-sm" 
                          onClick={() => handleRemoveItemRow(index)}
                          style={{ alignSelf: 'flex-end', height: '38px' }}
                        >
                          Remove
                        </button>

                        {/* Client-side stock warning indicator warnings */}
                        {selectedProd && selectedProd.quantity < item.quantity && (
                          <div style={{ gridColumn: 'span 4', color: 'var(--accent-danger)', fontSize: '0.8rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <span>⚠ Warning: Requested quantity ({item.quantity}) exceeds available stock ({selectedProd.quantity}). Checkout will fail.</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={handleAddItemRow}
                  style={{ marginTop: '0.5rem' }}
                >
                  + Add Item Row
                </button>
              </div>

              {/* Right Panel: Customer select Checkout and Order total */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div className="glass-card">
                  <h3 style={{ marginBottom: '1.25rem', fontSize: '1.1rem', fontWeight: 600 }}>Checkout Summary</h3>

                  {/* Customer Select Dropdown */}
                  <div className="form-group">
                    <label className="form-label">Select Customer</label>
                    <select 
                      className="form-control"
                      value={orderCustomer}
                      onChange={(e) => setOrderCustomer(e.target.value)}
                      required
                    >
                      <option value="">Select client...</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.full_name} ({c.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <hr style={{ borderColor: 'var(--border-color)', margin: '1.25rem 0' }} />

                  {/* Overall total price indicator */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Total amount:</span>
                    <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                      ${calculateLiveTotal().toFixed(2)}
                    </span>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                    Place Order
                  </button>
                </div>
              </div>

            </div>
          </form>
        </>
      )}

      {/* Invoice Details dialog modal */}
      {invoiceModalOpen && selectedOrder && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <div>
                <h2>Purchase Invoice</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Invoice Code: #ORD-{selectedOrder.id}</p>
              </div>
              <button className="modal-close" onClick={() => setInvoiceModalOpen(false)}>&times;</button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              <div>
                <strong style={{ color: 'var(--text-secondary)' }}>Billed To:</strong>
                <p style={{ marginTop: '0.25rem', fontWeight: 600 }}>{selectedOrder.customer_name}</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Client ID: #{selectedOrder.customer_id}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong style={{ color: 'var(--text-secondary)' }}>Date:</strong>
                <p style={{ marginTop: '0.25rem', color: 'var(--text-secondary)' }}>
                  {new Date(selectedOrder.created_at).toLocaleString()}
                </p>
              </div>
            </div>

            <h4 style={{ marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>Itemized Items</h4>
            <div className="table-container" style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', maxHeight: '180px', overflowY: 'auto' }}>
              <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.01)' }}>
                    <th>SKU</th>
                    <th>Product</th>
                    <th style={{ textAlign: 'center' }}>Qty</th>
                    <th style={{ textAlign: 'right' }}>Price</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ color: 'var(--accent-cyan)' }}>{item.product_sku}</td>
                      <td>{item.product_name}</td>
                      <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                      <td style={{ textAlign: 'right' }}>${parseFloat(item.unit_price).toFixed(2)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>${parseFloat(item.total_price).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Invoice Total:</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                ${parseFloat(selectedOrder.total_amount).toFixed(2)}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setInvoiceModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
