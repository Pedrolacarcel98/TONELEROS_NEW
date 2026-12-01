from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class PushKeys(BaseModel):
    p256dh: str
    auth: str


class PushSubscribeRequest(BaseModel):
    endpoint: str
    keys: PushKeys
    device_label: Optional[str] = None
    user_id: Optional[int] = None


class PushUnsubscribeRequest(BaseModel):
    endpoint: str


class PushSubscriptionResponse(BaseModel):
    id: int
    endpoint: str
    device_label: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PushTestRequest(BaseModel):
    endpoint: Optional[str] = None
