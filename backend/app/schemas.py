from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
from decimal import Decimal
from datetime import datetime

# ==========================================
# PRODUCT VALIDATION SCHEMAS
# ==========================================
class ProductBase(BaseModel):
    sku: str = Field(..., min_length=1, max_length=50, description="Unique SKU code")
    name: str = Field(..., min_length=1, max_length=150, description="Product name")
    description: Optional[str] = Field(None, description="Optional product description")
    price: Decimal = Field(..., gt=Decimal('0.00'), max_digits=10, decimal_places=2, description="Price must be greater than 0")
    quantity: int = Field(..., ge=0, description="Quantity cannot be negative")

    @field_validator('sku')
    @classmethod
    def clean_sku(cls, v: str) -> str:
        return v.strip().upper()

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    sku: Optional[str] = Field(None, min_length=1, max_length=50)
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = None
    price: Optional[Decimal] = Field(None, gt=Decimal('0.00'), max_digits=10, decimal_places=2)
    quantity: Optional[int] = Field(None, ge=0)

    @field_validator('sku')
    @classmethod
    def clean_sku(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return v.strip().upper()
        return v

class ProductResponse(ProductBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# CUSTOMER VALIDATION SCHEMAS
# ==========================================
class CustomerBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100, description="Full name is required")
    email: str = Field(..., max_length=255, description="Unique email address")
    phone: Optional[str] = Field(None, max_length=20, description="Optional phone number")
    address: Optional[str] = Field(None, description="Optional address info")

    @field_validator('email')
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        if "@" not in v or "." not in v:
            raise ValueError("Invalid email format. Must contain '@' and '.'")
        return v.strip().lower()

class CustomerCreate(CustomerBase):
    pass

class CustomerResponse(CustomerBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# ORDER ITEM VALIDATION SCHEMAS
# ==========================================
class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., gt=0, description="Quantity must be greater than 0")

class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: Decimal
    total_price: Decimal
    product_sku: Optional[str] = None
    product_name: Optional[str] = None

    class Config:
        from_attributes = True


# ==========================================
# ORDER VALIDATION SCHEMAS
# ==========================================
class OrderCreate(BaseModel):
    customer_id: int
    items: List[OrderItemCreate] = Field(..., min_length=1, description="Order must contain at least 1 item")

class OrderResponse(BaseModel):
    id: int
    customer_id: int
    status: str
    total_amount: Decimal
    created_at: datetime
    customer_name: Optional[str] = None
    items: List[OrderItemResponse]

    class Config:
        from_attributes = True


# ==========================================
# DASHBOARD RESPONSE SCHEMAS
# ==========================================
class LowStockAlert(BaseModel):
    id: int
    sku: str
    name: str
    quantity: int

class DashboardResponse(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_products: List[LowStockAlert]
