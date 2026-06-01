from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List
from decimal import Decimal

from .database import engine, Base, get_db
from . import models, schemas

# Initialize database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Inventory & Order Management API",
    description="FastAPI Backend - Phase 2 Complete API & Business Logic",
    version="1.0.0"
)

# Configure CORS Middleware for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Helper function to serialize database Order objects into Pydantic models
def serialize_order(order: models.Order) -> dict:
    return {
        "id": order.id,
        "customer_id": order.customer_id,
        "status": order.status,
        "total_amount": order.total_amount,
        "created_at": order.created_at,
        "customer_name": order.customer.full_name if order.customer else "Unknown Customer",
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total_price": item.total_price,
                "product_sku": item.product.sku if item.product else "N/A",
                "product_name": item.product.name if item.product else "Unknown Product"
            } for item in order.items
        ]
    }


@app.get("/health")
def health():
    return {
        "status": "active",
        "service": "Inventory Management API - Complete Setup",
        "phase": 2
    }


# ==========================================
# PRODUCT ENDPOINTS
# ==========================================

@app.get("/products", response_model=List[schemas.ProductResponse])
def get_all_products(db: Session = Depends(get_db)):
    """
    Retrieves all products from the catalog.
    """
    return db.query(models.Product).order_by(models.Product.name.asc()).all()


@app.get("/products/{id}", response_model=schemas.ProductResponse)
def get_single_product(id: int, db: Session = Depends(get_db)):
    """
    Retrieves a single product by its integer ID.
    """
    product = db.query(models.Product).filter(models.Product.id == id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"Product with ID {id} not found."
        )
    return product


@app.post("/products", response_model=schemas.ProductResponse, status_code=status.HTTP_201_CREATED)
def create_new_product(product_in: schemas.ProductCreate, db: Session = Depends(get_db)):
    """
    Creates a new product in the catalog. Enforces unique SKU, price > 0, and quantity >= 0.
    """
    existing_product = db.query(models.Product).filter(models.Product.sku == product_in.sku).first()
    if existing_product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Product with SKU '{product_in.sku}' already exists."
        )

    db_product = models.Product(**product_in.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


@app.put("/products/{id}", response_model=schemas.ProductResponse)
def update_existing_product(id: int, product_in: schemas.ProductUpdate, db: Session = Depends(get_db)):
    """
    Updates details of an existing product in the catalog.
    """
    db_product = db.query(models.Product).filter(models.Product.id == id).first()
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"Product with ID {id} not found."
        )

    update_data = product_in.model_dump(exclude_unset=True)

    if "sku" in update_data and update_data["sku"] != db_product.sku:
        existing_product = db.query(models.Product).filter(models.Product.sku == update_data["sku"]).first()
        if existing_product:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product with SKU '{update_data['sku']}' already exists."
            )

    for key, value in update_data.items():
        setattr(db_product, key, value)

    db.commit()
    db.refresh(db_product)
    return db_product


@app.delete("/products/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_existing_product(id: int, db: Session = Depends(get_db)):
    """
    Deletes a product by its integer ID. Blocks deletion if references exist in active transactions.
    """
    db_product = db.query(models.Product).filter(models.Product.id == id).first()
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"Product with ID {id} not found."
        )

    try:
        db.delete(db_product)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete product. It is referenced in existing customer orders."
        )


# ==========================================
# CUSTOMER ENDPOINTS
# ==========================================

@app.get("/customers", response_model=List[schemas.CustomerResponse])
def get_all_customers(db: Session = Depends(get_db)):
    """
    Retrieves all registered customers from the database, ordered alphabetically.
    """
    return db.query(models.Customer).order_by(models.Customer.full_name.asc()).all()


@app.get("/customers/{id}", response_model=schemas.CustomerResponse)
def get_single_customer(id: int, db: Session = Depends(get_db)):
    """
    Retrieves a single customer by their integer ID.
    """
    customer = db.query(models.Customer).filter(models.Customer.id == id).first()
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with ID {id} not found."
        )
    return customer


@app.post("/customers", response_model=schemas.CustomerResponse, status_code=status.HTTP_201_CREATED)
def create_new_customer(customer_in: schemas.CustomerCreate, db: Session = Depends(get_db)):
    """
    Registers a new customer. Enforces unique email constraints.
    """
    existing_customer = db.query(models.Customer).filter(models.Customer.email == customer_in.email).first()
    if existing_customer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Customer with email '{customer_in.email}' already exists."
        )

    db_customer = models.Customer(**customer_in.model_dump())
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer


@app.delete("/customers/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_existing_customer(id: int, db: Session = Depends(get_db)):
    """
    Deletes a customer by their integer ID. Blocks deletion if they have active orders.
    """
    db_customer = db.query(models.Customer).filter(models.Customer.id == id).first()
    if not db_customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with ID {id} not found."
        )

    try:
        db.delete(db_customer)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete customer. They have order history registered in the database."
        )


# ==========================================
# ORDER ENDPOINTS
# ==========================================

@app.get("/orders", response_model=List[schemas.OrderResponse])
def get_all_orders(db: Session = Depends(get_db)):
    """
    Fetches all orders, ordered by creation date descending.
    """
    orders = db.query(models.Order).order_by(models.Order.created_at.desc()).all()
    return [serialize_order(o) for o in orders]


@app.get("/orders/{id}", response_model=schemas.OrderResponse)
def get_single_order(id: int, db: Session = Depends(get_db)):
    """
    Fetches details of a specific order with its associated items.
    """
    order = db.query(models.Order).filter(models.Order.id == id).first()
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"Order with ID {id} not found."
        )
    return serialize_order(order)


@app.post("/orders", response_model=schemas.OrderResponse, status_code=status.HTTP_201_CREATED)
def create_new_order(order_in: schemas.OrderCreate, db: Session = Depends(get_db)):
    """
    Creates an order. Performs stock locks, stock checks, deductions, and backend calculations.
    """
    # 1. Verify customer exists
    customer = db.query(models.Customer).filter(models.Customer.id == order_in.customer_id).first()
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"Customer with ID {order_in.customer_id} not found."
        )

    try:
        calculated_total = Decimal("0.00")
        items_to_save = []

        # 2. Iterate items, locked inside database transaction using with_for_update()
        for item_in in order_in.items:
            product = db.query(models.Product).filter(models.Product.id == item_in.product_id).with_for_update().first()
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Product with ID {item_in.product_id} not found."
                )

            # Insufficient stock verification
            if product.quantity < item_in.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock for product '{product.name}' (SKU: {product.sku}). Available: {product.quantity}, Requested: {item_in.quantity}."
                )

            # Deduct stock
            product.quantity -= item_in.quantity

            unit_price = product.price
            item_total = unit_price * item_in.quantity
            calculated_total += item_total

            # Prepare OrderItem
            db_item = models.OrderItem(
                product_id=product.id,
                quantity=item_in.quantity,
                unit_price=unit_price,
                total_price=item_total
            )
            items_to_save.append(db_item)

        # 3. Save parent Order
        db_order = models.Order(
            customer_id=order_in.customer_id,
            status="Pending",
            total_amount=calculated_total
        )
        db.add(db_order)
        db.flush()  # Acquire auto-generated Order ID

        # 4. Attach order_id to children and save
        for item in items_to_save:
            item.order_id = db_order.id
            db.add(item)

        db.commit()
        db.refresh(db_order)
        return serialize_order(db_order)

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to compile checkout transaction: {str(e)}"
        )


@app.delete("/orders/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_existing_order(id: int, db: Session = Depends(get_db)):
    """
    Deletes an order. Automatically replenishes product stock back to inventories.
    """
    order = db.query(models.Order).filter(models.Order.id == id).first()
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"Order with ID {id} not found."
        )

    try:
        # Replenish stock on deletion if the order was not already cancelled
        if order.status != "Cancelled":
            for item in order.items:
                product = db.query(models.Product).filter(models.Product.id == item.product_id).with_for_update().first()
                if product:
                    product.quantity += item.quantity

        db.delete(order)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete order: {str(e)}"
        )


# ==========================================
# DASHBOARD ENDPOINT
# ==========================================

@app.get("/dashboard", response_model=schemas.DashboardResponse)
def get_dashboard_summary(db: Session = Depends(get_db)):
    """
    Compiles summary analytics showing total products, customers, orders, and low stock warnings.
    """
    total_products = db.query(models.Product).count()
    total_customers = db.query(models.Customer).count()
    total_orders = db.query(models.Order).count()

    # Query low stock catalog items (quantity < 10)
    low_stock = db.query(models.Product).filter(models.Product.quantity < 10).order_by(models.Product.quantity.asc()).all()
    low_stock_products = [
        {
            "id": p.id,
            "sku": p.sku,
            "name": p.name,
            "quantity": p.quantity
        } for p in low_stock
    ]

    return {
        "total_products": total_products,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "low_stock_products": low_stock_products
    }
