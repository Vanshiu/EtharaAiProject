import React, { useState, useEffect } from 'react';
import { productService, getErrorMessage } from '../services/api';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Local Notifications State
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal Dialog Form States
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    price: '',
    quantity: ''
  });

  const fetchProducts = () => {
    setLoading(true);
    productService.getAll()
      .then((res) => {
        setProducts(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err));
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleOpenCreate = () => {
    setError('');
    setSuccess('');
    setEditingProduct(null);
    setFormData({
      sku: '',
      name: '',
      description: '',
      price: '',
      quantity: ''
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (product) => {
    setError('');
    setSuccess('');
    setEditingProduct(product);
    setFormData({
      sku: product.sku,
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      quantity: product.quantity.toString()
    });
    setModalOpen(true);
  };

  const handleDelete = (id, name) => {
    setError('');
    setSuccess('');
    if (window.confirm(`Are you sure you want to delete product "${name}"?`)) {
      productService.delete(id)
        .then(() => {
          setSuccess('Product deleted successfully.');
          fetchProducts();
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

    // Field parameter checks
    if (!formData.sku || !formData.name || !formData.price || formData.quantity === '') {
      setError('All fields (except description) are required.');
      return;
    }

    const priceNum = parseFloat(formData.price);
    const qtyNum = parseInt(formData.quantity);

    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Price must be a positive number greater than 0.');
      return;
    }
    if (isNaN(qtyNum) || qtyNum < 0) {
      setError('Stock quantity cannot be negative.');
      return;
    }

    const payload = {
      sku: formData.sku,
      name: formData.name,
      description: formData.description || null,
      price: priceNum,
      quantity: qtyNum
    };

    const action = editingProduct 
      ? productService.update(editingProduct.id, payload)
      : productService.create(payload);

    action
      .then(() => {
        setSuccess(`Product ${editingProduct ? 'updated' : 'registered'} successfully.`);
        setModalOpen(false);
        fetchProducts();
      })
      .catch((err) => {
        setError(getErrorMessage(err));
      });
  };

  const filteredProducts = products.filter(product => 
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fade-in">
      <header className="page-header">
        <div className="page-title">
          <h1>Product Catalog</h1>
          <p>Register catalog items, check stock levels, and assign SKUs</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          Add Product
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

      {/* Filter Toolbar Panel */}
      <section className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search by SKU or name..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ maxWidth: '400px' }}
          />
        </div>
      </section>

      {/* Products Table Panel */}
      <section className="glass-card">
        {loading ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '1rem' }}>Loading catalog items...</p>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>SKU Code</th>
                  <th>Product Name</th>
                  <th>Description</th>
                  <th>Unit Price</th>
                  <th>Stock Available</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                      {searchTerm ? 'No products match search criteria.' : 'No catalog items registered.'}
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td style={{ fontWeight: 600, color: 'var(--accent-cyan)' }}>{product.sku}</td>
                      <td style={{ fontWeight: 500 }}>{product.name}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {product.description || '-'}
                      </td>
                      <td style={{ fontWeight: 600 }}>${parseFloat(product.price).toFixed(2)}</td>
                      <td>
                        <span className={`badge ${product.quantity < 10 ? (product.quantity === 0 ? 'badge-cancelled' : 'badge-pending') : 'badge-completed'}`}>
                          {product.quantity} units
                        </span>
                      </td>
                      <td>
                        <div className="actions-cell" style={{ justifyContent: 'flex-end' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => handleOpenEdit(product)}>
                            Edit
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(product.id, product.name)}>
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

      {/* Creation and Edit Modals */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="glass-card modal-content">
            <div className="modal-header">
              <h2>{editingProduct ? 'Modify Product Catalog Details' : 'Register New Product'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">SKU Code (Must be unique)</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. CORE-I5-LAPTOP" 
                  value={formData.sku} 
                  onChange={(e) => setFormData({...formData, sku: e.target.value})}
                  disabled={!!editingProduct}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Dell Latitude 5420" 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea 
                  className="form-control" 
                  rows="2"
                  placeholder="Provide specifications..." 
                  value={formData.description} 
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Unit Price ($)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="form-control" 
                    placeholder="0.00" 
                    value={formData.price} 
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock Quantity</label>
                  <input 
                    type="number" 
                    step="1"
                    className="form-control" 
                    placeholder="0" 
                    value={formData.quantity} 
                    onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
