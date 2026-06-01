import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Load PostgreSQL connection URL from environment variables
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@db:5432/inventory_db")

# Create SQLAlchemy connection engine
engine = create_engine(DATABASE_URL)

# Configure database session local instance factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative base model class
Base = declarative_base()

# Request scoped session generator dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
