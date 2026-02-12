import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

# Singleton-style database connection
_client = None

def get_db():
    global _client
    uri = os.getenv("MONGODB_URI")
    
    if not uri:
        raise ValueError("MONGODB_URI not found in .env file")
    
    if _client is None:
        # ✅ Using the async client
        _client = AsyncIOMotorClient(uri)
        print("--- ✅ Connected to MongoDB Atlas (Async Mode) ---")
    
    # ✅ Make sure 'nepali_news_db' matches your Atlas database name
    return _client.nepali_news_db  

# Optional: Add a helper to close connection on app shutdown
async def close_db():
    global _client
    if _client:
        _client.close()
        print("--- 🛑 MongoDB Connection Closed ---")