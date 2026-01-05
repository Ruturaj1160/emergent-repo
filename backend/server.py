from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from motor.motor_asyncio import AsyncIOMotorClient
from contextlib import asynccontextmanager
from dotenv import load_dotenv
import os

load_dotenv()

# Import routes
from routes import auth, conversations, chat

# Database
db_client = None
db = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    global db_client, db
    mongo_url = os.getenv("MONGO_URL")
    db_client = AsyncIOMotorClient(mongo_url)
    db = db_client.get_database()
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.conversations.create_index("user_id")
    await db.messages.create_index("conversation_id")
    
    print("✅ Database connected and indexes created")
    
    yield
    
    # Shutdown
    if db_client:
        db_client.close()
        print("❌ Database connection closed")

app = FastAPI(title="ChatGPT Clone API", lifespan=lifespan)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get database
def get_db():
    return db

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(conversations.router, prefix="/api/conversations", tags=["conversations"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "message": "ChatGPT Clone API is running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8001, reload=True)