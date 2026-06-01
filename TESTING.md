# Verification & Testing Guide

This guide outlines the step-by-step procedures for testing the correctness, concurrency safety, relational integrity, and UI behaviors of the **Inventory & Order Management System**.

---

## 1. Backend REST API Integration Checklist

You can test these endpoints directly using the FastAPI Swagger documentation UI at `http://localhost:8000/docs`.

### A. Product Catalog APIs (`/products`)
- [ ] **Create Product (`POST /products`)**:
  - Request body:
    ```json
    {
      "sku": "LAPTOP-01",
      "name": "ThinkPad T14s",
      "description": "AMD Ryzen 7, 32GB RAM",
      "price": 1250.00,
      "quantity": 15
    }
    ```
  - Verify: Response yields `201 Created` status with assigned ID.
  - Verify: Creating another product with the *same* SKU returns `400 Bad Request` ("Product with SKU 'LAPTOP-01' already exists.").
  - Verify: Creating a product with price `0` or stock `-5` returns `422 Unprocessable Entity`.
- [ ] **List Products (`GET /products`)**:
  - Verify: Returns list sorted alphabetically by product name.
- [ ] **Modify Product (`PUT /products/{id}`)**:
  - Verify: Partial updates are saved, and changing SKU string updates correctly or blocks if changed to a pre-existing duplicate.
- [ ] **Delete Product (`DELETE /products/{id}`)**:
  - Verify: Deleting a product returns `204 No Content`.
  - Verify: Deleting a product that is referenced in an active Order returns `400 Bad Request` ("Cannot delete product. It is referenced in existing customer orders.").

### B. Customer Directory APIs (`/customers`)
- [ ] **Create Customer (`POST /customers`)**:
  - Request body:
    ```json
    {
      "full_name": "Jane Doe",
      "email": "jane.doe@example.com",
      "phone": "+1 (555) 123-4567",
      "address": "123 Main St, New York, NY 10001"
    }
    ```
  - Verify: Yields `201 Created` with a new Customer ID.
  - Verify: Creating duplicate emails returns `400 Bad Request`.
  - Verify: Invalid email format (e.g. `janedoe.com`) returns `422 Unprocessable Entity`.
- [ ] **Delete Customer (`DELETE /customers/{id}`)**:
  - Verify: Deleting a client profile with historical orders returns `400 Bad Request` ("Cannot delete customer. They have order history registered in the database.").

### C. Transaction Checkout APIs (`/orders`)
- [ ] **Create Order (`POST /orders`)**:
  - Request body:
    ```json
    {
      "customer_id": 1,
      "items": [
        {
          "product_id": 1,
          "quantity": 2
        }
      ]
    }
    ```
  - Verify: Response yields `201 Created`.
  - Verify: The product stock of ID 1 has automatically decreased by 2 units.
  - Verify: Order total amount on response is calculated correctly on the backend (`price * quantity`).
- [ ] **Validation and Rollback (Transactional Safety)**:
  - If you request product ID 1 with a quantity *greater* than its available stock (e.g. 999 units):
    - Verify: Response yields `400 Bad Request` indicating insufficient stock.
    - Verify: The database transaction was rolled back and *no* stock was deducted for any other items in the request body.
- [ ] **Delete Order (`DELETE /orders/{id}`)**:
  - Verify: Returns `204 No Content`.
  - Verify: Product inventory stock has automatically replenished (increased) back by the deleted order quantity.

### D. Dashboard Analytics (`/dashboard`)
- [ ] **Metrics Summary (`GET /dashboard`)**:
  - Verify: Returns correct total indicators (`total_products`, `total_customers`, `total_orders`).
  - Verify: Items with stock count `< 10` are listed in the `low_stock_products` warning block.

---

## 2. Frontend User Interface Checklist

Launch the frontend client at `http://localhost:3000` to test the visual flow.

- [ ] **Overview Page**:
  - Verify: Renders all KPI metrics cards, the lowest inventory indicators, and warning list items.
- [ ] **Catalog Page**:
  - Verify: Add Product modal contains validations for positive price and non-negative stock.
  - Verify: Deletions prompt a standard window confirmation box.
- [ ] **Directory Page**:
  - Verify: Registers customer profiles and validates email input formats.
- [ ] **Checkout Page**:
  - Verify: Adding item lines updates the overall purchase total dynamically.
  - Verify: Selected product outlines real-time warnings if selected quantities exceed available inventory.
  - Verify: Placing orders redirects to list view showing the new order at the top.
  - Verify: Clicking "View Invoice" on an order displays an itemized receipt listing unit price and line totals.
