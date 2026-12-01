"""Recuperar la contraseña por correo: reemplaza al código de recuperación.

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-01
"""

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # El código de recuperación ya no se usa (pedido del profesor, 2026-12-01)
    op.drop_column("users", "recovery_code_hash")
    # Cuándo se envió la última contraseña por correo: limita los envíos a uno cada 2 minutos
    op.add_column("users", sa.Column("password_emailed_at", sa.DateTime, nullable=True))


def downgrade() -> None:
    op.drop_column("users", "password_emailed_at")
    op.add_column("users", sa.Column("recovery_code_hash", sa.String(255), nullable=True))
