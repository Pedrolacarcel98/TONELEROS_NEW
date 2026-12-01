from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, UniqueConstraint
from app.db.base import Base


class PushSubscription(Base):
    __tablename__ = "push_subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    endpoint = Column(String(500), unique=True, nullable=False, index=True)
    p256dh = Column(String(255), nullable=False)
    auth = Column(String(255), nullable=False)
    device_label = Column(String(200), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PushReminderLog(Base):
    __tablename__ = "push_reminder_logs"
    __table_args__ = (
        UniqueConstraint("event_id", "reminder_type", "target_datetime", name="uq_event_reminder_target"),
    )

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, nullable=False, index=True)
    reminder_type = Column(String(32), nullable=False)  # "DAY_BEFORE" | "TWO_HOURS_BEFORE"
    target_datetime = Column(String(32), nullable=False)  # "YYYY-MM-DD HH:MM"
    sent_at = Column(DateTime, default=datetime.utcnow)
