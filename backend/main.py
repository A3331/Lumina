import asyncio
import numpy as np
from datetime import timedelta, datetime, timezone
from typing import Annotated, List, Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, BackgroundTasks, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, BeforeValidator, Field
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from bson import ObjectId
from sklearn.cluster import AgglomerativeClustering
from sklearn.manifold import TSNE
from apscheduler.schedulers.background import BackgroundScheduler

# --- INTERNAL IMPORTS ---
from database import get_db
from ai_engine import NepaliAIEngine
from ingestor import NepaliIngestor
from auth_utils import hash_password, verify_password, create_access_token, decode_access_token

# --- 1. PYDANTIC & MONGO CONFIG ---
PyObjectId = Annotated[str, BeforeValidator(str)]

class UserAuth(BaseModel):
    email: EmailStr
    password: str

class ArticleResponse(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    title: str
    content: Optional[str] = None
    source: Optional[str] = None
    category: Optional[str] = None
    url: Optional[str] = None
    image_url: Optional[str] = None
    created_at: Optional[datetime] = None
    
    model_config = {"populate_by_name": True, "arbitrary_types_allowed": True}

# --- 2. AUTH DEPENDENCY ---
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme)):
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    db = get_db()
    user = await db.users.find_one({"email": payload["sub"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# --- 3. BACKGROUND JOBS ---

async def perform_clustering_logic():
    db = get_db()
    ai = NepaliAIEngine()
    print(f"--- 🧩 [{datetime.now(timezone.utc)}] Starting Clustering Job ---")
    
    recent_time = datetime.now(timezone.utc) - timedelta(days=2)
    articles = await db.articles.find({
        "cluster_id": None,
        "created_at": {"$gte": recent_time}
    }).to_list(1000)
    
    if len(articles) < 3: 
        print("⚠️ Not enough articles for clustering.")
        return

    vectors = np.array([a['embedding'] for a in articles])
    model = AgglomerativeClustering(n_clusters=None, distance_threshold=0.25, metric='cosine', linkage='average')
    labels = model.fit_predict(vectors)
    
    grouped = {}
    for idx, label in enumerate(labels):
        if label not in grouped: grouped[label] = []
        grouped[label].append(articles[idx])
        
    for label, group in grouped.items():
        if len(group) < 2: continue
        
        group_texts = [a['content'] for a in group if a.get('content')]
        summary = ai.summarize_cluster(group_texts)
        meta = ai.extract_metadata(summary) 
        
        cluster_doc = {
            "summary": summary,
            "title": group[0]['title'],
            "keywords": meta.get("keywords", []),    
            "iptc_type": meta.get("iptc_type", "General"),
            "category": meta.get("iptc_type"), 
            "article_count": len(group),
            "image_url": next((a.get('image_url') for a in group if a.get('image_url')), None),
            "articles": [{"id": str(a['_id']), "title": a['title'], "source": a.get('source')} for a in group],
            "created_at": datetime.now(timezone.utc)
        }
        
        res = await db.clusters.insert_one(cluster_doc)
        await db.articles.update_many(
            {"_id": {"$in": [a['_id'] for a in group]}}, 
            {"$set": {"cluster_id": str(res.inserted_id)}}
        )
    print("--- ✅ Clustering Completed ---")

async def fetch_latest_news_job():
    db = get_db()
    ingestor = NepaliIngestor(db)
    print(f"--- 🚀 [{datetime.now(timezone.utc)}] NewsData API Fetch Cycle Started ---")
    
    # 1. Fetch via NewsData API
    await ingestor.fetch_trending_nepal_news() 
    
    # 2. Run clustering on new articles
    await perform_clustering_logic()

# --- 4. LIFESPAN & APP SETUP ---

@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler = BackgroundScheduler()
    # Run fetch every 4 hours automatically
    scheduler.add_job(lambda: asyncio.run(fetch_latest_news_job()), 'interval', hours=4)
    scheduler.start()
    
    # Run initial fetch in background on startup
    asyncio.create_task(fetch_latest_news_job())
    
    yield
    scheduler.shutdown()

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- 5. ROUTES ---

# @app.post("/auth/login")
# async def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends()):
#     db = get_db()
#     try:
#         json_data = await request.json()
#         email, password = json_data.get("email"), json_data.get("password")
#     except:
#         email, password = form_data.username, form_data.password

#     db_user = await db.users.find_one({"email": email})
#     if not db_user or not verify_password(password, db_user["password"]):
#         raise HTTPException(status_code=401, detail="Invalid credentials")
    
#     token = create_access_token({"sub": db_user["email"]})
#     return {"access_token": token, "token": token, "token_type": "bearer", "email": db_user["email"]}

@app.post("/auth/login")
async def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends()):
    db = get_db()
    
    # Safely extract credentials whether frontend sent JSON or Form Data
    try:
        json_data = await request.json()
        email, password = json_data.get("email"), json_data.get("password")
    except:
        email, password = form_data.username, form_data.password

    # 1. Check if user exists in the database
    db_user = await db.users.find_one({"email": email})
    
    # 2. Check if the password matches the hashed password
    if not db_user or not verify_password(password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create the session token
    token = create_access_token({"sub": db_user["email"]})
    
    # Safely get the role (fallback to "user" if it doesn't exist)
    user_role = db_user.get("role", "user")
    
    # 3. MUST return the role here so React knows they are an admin!
    return {
        "access_token": token, 
        "token": token, 
        "token_type": "bearer", 
        "email": db_user["email"],
        "role": user_role
    }

@app.get("/news", response_model=List[ArticleResponse])
async def get_news(category: str = Query(None), limit: int = 20):
    db = get_db()
    query = {"category": category} if category else {}
    articles = await db.articles.find(query).sort("created_at", -1).limit(limit).to_list(limit)
    
    for a in articles:
        if not a.get("image_url"):
            a["image_url"] = "https://placehold.co/600x400/e2e8f0/1e293b?text=Lumina+News"
            
    return articles

@app.get("/search")
async def search_api(q: str = Query(...)):
    db = get_db()
    ai = NepaliAIEngine()
    ingestor = NepaliIngestor(db)
    
    try:
        print(f"🌍 Triggering live fetch for query: {q}")
        await ingestor.fetch_and_process(query=q)
        
        # 1. 🛑 Give Atlas Vector Search 1.5 seconds to update its index
        await asyncio.sleep(5)
        
        query_vec = ai.get_embedding(q)
        
        pipeline = [
            {
                "$vectorSearch": {
                    "index": "vector_index", 
                    "path": "embedding",
                    "queryVector": query_vec,
                    "numCandidates": 50,
                    "limit": 10
                }
            },
            {"$addFields": {"score": {"$meta": "vectorSearchScore"}}},
            {"$project": {"embedding": 0}}
        ]
        
        results = await db.articles.aggregate(pipeline).to_list(10)
        
        # 2. 🛑 Fallback: If Vector Search finds nothing, do a standard text search
        if not results:
            print("⚠️ Vector search returned 0 results. Trying text/regex fallback...")
            fallback_query = {
                "$or": [
                    {"title": {"$regex": q, "$options": "i"}},
                    {"content": {"$regex": q, "$options": "i"}},
                    {"category": {"$regex": q, "$options": "i"}}
                ]
            }
            results = await db.articles.find(fallback_query).sort("created_at", -1).limit(10).to_list(10)
            
        print(f"🎯 Found {len(results)} results to send to frontend.")

        for r in results: 
            r["_id"] = str(r["_id"])
            
        return {"results": results}
        
    except Exception as e:
        print(f"❌ Search Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/fetch-now")
async def trigger_fetch(background_tasks: BackgroundTasks, user=Depends(get_current_user)):
    """Manually triggers the newsdata.io ingestor via API"""
    background_tasks.add_task(fetch_latest_news_job)
    return {"message": "News fetch started in background"}

@app.get("/admin/comprehensive-stats")
async def get_admin_comprehensive(user=Depends(get_current_user)):
    try:
        db = get_db()
        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        
        total_articles = await db.articles.count_documents({}) or 0
        total_users = await db.users.count_documents({}) or 0
        total_clusters = await db.clusters.count_documents({}) or 0
        fetched_today = await db.articles.count_documents({"created_at": {"$gte": today_start}}) or 0

        # Dynamically aggregate active sources from today's fetches
        pipeline = [
            {"$match": {"created_at": {"$gte": today_start}}},
            {"$group": {"_id": "$source", "count": {"$sum": 1}}}
        ]
        sources_agg = await db.articles.aggregate(pipeline).to_list(100)
        source_stats = {s["_id"] if s["_id"] else "Unknown": s["count"] for s in sources_agg}

        return {
            "total_articles": total_articles,
            "total_users": total_users,
            "total_clusters": total_clusters,
            "fetched_today": fetched_today,
            "health": {
                "fetched_today": fetched_today,
                "sources": source_stats
            }
        }
    except Exception as e:
        print(f"CRITICAL STATS ERROR: {e}")
        return {
            "total_articles": 0, "total_users": 0, "total_clusters": 0, "fetched_today": 0,
            "health": {"fetched_today": 0, "sources": {}}
        }

@app.get("/admin/clusters-detailed")
async def get_clusters_detailed(user=Depends(get_current_user)):
    db = get_db()
    clusters = await db.clusters.find().sort("created_at", -1).limit(20).to_list(20)
    for c in clusters:
        c["_id"] = str(c["_id"])
    return clusters

@app.get("/admin/cluster-viz")
async def get_cluster_viz_data(user=Depends(get_current_user)):
    db = get_db()
    articles = await db.articles.find({"embedding": {"$exists": True}}).limit(100).to_list(100)
    
    if len(articles) < 5:
        return []

    try:
        embeddings = np.array([a['embedding'] for a in articles])
        tsne = TSNE(n_components=2, perplexity=min(30, len(articles)-1), random_state=42)
        vis_dims = tsne.fit_transform(embeddings)

        return [{
            "x": float(vis_dims[i, 0]), 
            "y": float(vis_dims[i, 1]),
            "label": a['title'], 
            "category": a.get('category', 'General')
        } for i, a in enumerate(articles)]
    except Exception as e:
        print(f"Viz Error: {e}")
        return []

@app.post("/history/add")
async def add_to_history(article_id: str, user=Depends(get_current_user)):
    db = get_db()
    history_item = {
        "user_email": user["email"],
        "article_id": article_id,
        "clicked_at": datetime.now(timezone.utc)
    }
    
    await db.history.update_one(
        {"user_email": user["email"], "article_id": article_id},
        {"$set": history_item},
        upsert=True
    )
    return {"message": "History updated"}

@app.get("/history")
async def get_history(user=Depends(get_current_user)):
    db = get_db()
    history_records = await db.history.find({"user_email": user["email"]})\
        .sort("clicked_at", -1)\
        .limit(50)\
        .to_list(50)
    
    if not history_records:
        return []

    article_ids = [ObjectId(item["article_id"]) for item in history_records]
    articles = await db.articles.find({"_id": {"$in": article_ids}}).to_list(50)
    
    article_map = {str(a["_id"]): a for a in articles}
    
    results = []
    for record in history_records:
        art_id = record["article_id"]
        if art_id in article_map:
            article_data = article_map[art_id]
            article_data["_id"] = str(article_data["_id"])
            article_data["clicked_at"] = record["clicked_at"]
            results.append(article_data)
            
    return results

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)