from fastapi import APIRouter, HTTPException
from database import get_db
from bson import ObjectId
import datetime

router = APIRouter(prefix="/sources")

@router.get("/")
async def get_sources():
    db = get_db()
    sources = await db.sources.find().to_list(100)
    for s in sources:
        s["_id"] = str(s["_id"])
    return sources

@router.patch("/{source_id}/toggle")
async def toggle_source(source_id: str):
    db = get_db()
    source = await db.sources.find_one({"_id": ObjectId(source_id)})
    if not source:
        raise HTTPException(status_code=404, detail="Source not found")
    
    new_status = not source.get("is_active", True)
    await db.sources.update_one(
        {"_id": ObjectId(source_id)},
        {"$set": {"is_active": new_status}}
    )
    return {"status": "success", "is_active": new_status}