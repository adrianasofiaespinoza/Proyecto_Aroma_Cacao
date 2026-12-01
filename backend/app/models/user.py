from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Integer,
    String,
    UniqueConstraint,
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class User(Base):
    __tablename__ = "users"

    __table_args__ = (
        UniqueConstraint(
            "auth_provider",
            "provider_user_id",
            name="uq_social_account",
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    username: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False
    )

    full_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    email: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        nullable=False
    )

    password_hash: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="Read-only"
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True
    )

    # True con la contraseña inicial que escribió el Coordinator, la temporal de un reseteo
    # o la que llegó por correo: hasta cambiarla, solo puede usar /users/me, /users/me/password y el logout.
    must_change_password: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False
    )

    # Última vez que se envió una contraseña nueva por «¿Olvidaste la contraseña?»
    # (services/recovery.py): limita los envíos a uno cada 2 minutos por cuenta.
    password_emailed_at: Mapped[datetime | None] = mapped_column(
        DateTime,
        nullable=True
    )

    auth_provider: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="local"
    )

    provider_user_id: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        default=datetime.utcnow
    )
