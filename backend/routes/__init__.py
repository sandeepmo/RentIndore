from .admin import admin_bp
from .auth import auth_bp
from .customer import customer_bp
from .owner import owner_bp
from .properties import properties_bp

__all__ = ["admin_bp", "auth_bp", "customer_bp", "owner_bp", "properties_bp"]
