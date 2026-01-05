from pydantic import BaseModel, Field
from typing import Literal, Optional
from datetime import datetime
import uuid

class MessageCreate(BaseModel):
    content: str

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    conversation_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_schema_extra = {
            "example": {
                "id": "123e4567-e89b-12d3-a456-426614174000",
                "conversation_id": "conv-123",
                "role": "user",
                "content": "Hello!",
                "created_at": "2024-01-01T00:00:00"
            }
        }

class MessageResponse(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime