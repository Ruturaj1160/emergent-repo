from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from motor.motor_asyncio import AsyncIOMotorDatabase
from sse_starlette.sse import EventSourceResponse
from models.message import MessageCreate, Message
from utils.auth import decode_access_token
from datetime import datetime
import asyncio
import json
import os
from emergentintegrations.llm.chat import LlmChat, UserMessage

router = APIRouter()
security = HTTPBearer()

def get_db():
    from server import db
    return db

async def get_current_user_id(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_access_token(token)
    
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials"
        )
    
    return payload.get("user_id")

@router.post("/{conversation_id}/stream")
async def stream_chat(
    conversation_id: str,
    message_data: MessageCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    # Verify conversation belongs to user
    conversation = await db.conversations.find_one({
        "id": conversation_id,
        "user_id": user_id
    })
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )
    
    # Save user message
    user_message = Message(
        conversation_id=conversation_id,
        role="user",
        content=message_data.content
    )
    await db.messages.insert_one(user_message.dict())
    
    # Get conversation history
    messages = await db.messages.find(
        {"conversation_id": conversation_id}
    ).sort("created_at", 1).to_list(length=100)
    
    # Build conversation history for AI
    conversation_history = []
    for msg in messages[:-1]:  # Exclude the just-added user message
        conversation_history.append({
            "role": msg["role"],
            "content": msg["content"]
        })
    
    async def event_generator():
        try:
            # Initialize AI chat
            api_key = os.getenv("EMERGENT_LLM_KEY")
            chat = LlmChat(
                api_key=api_key,
                session_id=conversation_id,
                system_message="You are a helpful, creative, and intelligent AI assistant."
            ).with_model("openai", "gpt-5.2")
            
            # Get response (non-streaming)
            full_response = await asyncio.to_thread(
                chat.send_message,
                UserMessage(text=message_data.content)
            )
            
            # Stream the response character by character for smooth UX
            chunk_size = 5
            for i in range(0, len(full_response), chunk_size):
                chunk = full_response[i:i + chunk_size]
                yield {
                    "event": "message",
                    "data": json.dumps({"content": chunk, "done": False})
                }
                await asyncio.sleep(0.02)  # Small delay for smoother streaming
            
            # Save assistant message
            assistant_message = Message(
                conversation_id=conversation_id,
                role="assistant",
                content=full_response
            )
            await db.messages.insert_one(assistant_message.dict())
            
            # Update conversation
            await db.conversations.update_one(
                {"id": conversation_id},
                {
                    "$set": {"updated_at": datetime.utcnow()},
                    "$inc": {"message_count": 2}
                }
            )
            
            # Auto-generate title if first message
            if conversation.get("message_count", 0) == 0:
                title = message_data.content[:50] + ("..." if len(message_data.content) > 50 else "")
                await db.conversations.update_one(
                    {"id": conversation_id},
                    {"$set": {"title": title}}
                )
            
            # Send completion event
            yield {
                "event": "done",
                "data": json.dumps({
                    "id": assistant_message.id,
                    "done": True
                })
            }
            
        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"error": str(e)})
            }
    
    return EventSourceResponse(event_generator())