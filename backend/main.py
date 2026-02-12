import asyncio
import numpy as np
from datetime import timedelta, datetime, timezone # Added timezone
from typing import Annotated, List, Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, BackgroundTasks, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, BeforeValidator, Field
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from bson import ObjectId
from sklearn.cluster import AgglomerativeClustering
from sklearn.manifold import TSNE
from apscheduler.schedulers.asyncio import AsyncIOScheduler # Switched to Async

# --- INTERNAL IMPORTS ---
from database import get_db
from ai_engine import NepaliAIEngine
from ingestor import NepaliIngestor
from auth_utils import hash_password, verify_password, create_access_token, decode_access_token
from live_search_scraper import LiveNewsSearcher

# Global instances
live_searcher = LiveNewsSearcher()
ai_engine = NepaliAIEngine()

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
    print(f"--- 🧩 [{datetime.now()}] Starting Clustering Job ---")
    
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
        grouped.setdefault(label, []).append(articles[idx])
        
    for label, group in grouped.items():
        if len(group) < 2: continue
        
        group_texts = [a['content'] for a in group if a.get('content')]
        summary = ai_engine.summarize_cluster(group_texts)
        meta = ai_engine.extract_metadata(summary) 
        
        cluster_doc = {
            "summary": summary,
            "title": group[0]['title'],
            "keywords": meta.get("keywords", []),    
            "category": meta.get("iptc_type", "General"), 
            "article_count": len(group),
            "image_url": next((a['image_url'] for a in group if a.get('image_url')), None),
            "articles": [{"id": str(a['_id']), "title": a['title'], "source": a['source']} for a in group],
            "created_at": datetime.now(timezone.utc)
        }
        
        res = await db.clusters.insert_one(cluster_doc)
        await db.articles.update_many(
            {"_id": {"$in": [a['_id'] for a in group]}}, 
            {"$set": {"cluster_id": str(res.inserted_id)}}
        )
    print("--- ✅ Clustering Completed ---")

async def trending_refresh_job():
    db = get_db()
    ingestor = NepaliIngestor(db)
    print(f"--- 🚀 [{datetime.now()}] Scraper Cycle Started ---")
    
    # fetch_trending_nepal_news now returns saved_count
    count = await ingestor.fetch_trending_nepal_news() 
    
    now_str = datetime.now().strftime("%Y-%m-%d %I:%M %p")
    await db.sources.update_many(
        {"is_active": True}, 
        {"$set": {"last_scraped": now_str}}
    )
    
    if count > 0:
        await perform_clustering_logic()
    else:
        print("⏭️ Skipping clustering: No new articles found.")

# --- 4. LIFESPAN & APP SETUP ---

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Setup Async Scheduler
    scheduler = AsyncIOScheduler()
    scheduler.add_job(trending_refresh_job, 'interval', hours=4)
    scheduler.start()
    
    print("\n--- 🏁 Initial Startup Sync Initiated ---")
    asyncio.create_task(trending_refresh_job())
    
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

@app.post("/auth/login")
async def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends()):
    db = get_db()
    # Try to extract from JSON (React) or Form Data (Swagger)
    try:
        json_data = await request.json()
        email, password = json_data.get("email"), json_data.get("password")
    except:
        email, password = form_data.username, form_data.password

    db_user = await db.users.find_one({"email": email})
    if not db_user or not verify_password(password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": db_user["email"]})
    return {"access_token": token, "token": token, "token_type": "bearer", "email": db_user["email"]}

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
async def hybrid_search_api(q: str = Query(...)):
    db = get_db()
    now_utc = datetime.now(timezone.utc)
    query_vec = ai_engine.get_embedding(q)
    k = 60 

    # 1. Vector Search
    vector_results = await db.articles.aggregate([
        {
            "$vectorSearch": {
                "index": "vector_index",
                "path": "embedding",
                "queryVector": query_vec,
                "numCandidates": 100,
                "limit": 15
            }
        },
        {"$addFields": {"vs_score": {"$meta": "vectorSearchScore"}}}
    ]).to_list(15)

    # 2. Keyword Search (Boost Title)
    keyword_results = await db.articles.aggregate([
        {
            "$search": {
                "index": "keyword_index",
                "text": {
                    "query": q,
                    "path": ["title", "content"],
                    "score": { "boost": { "value": 5 } } 
                }
            }
        },
        {"$limit": 15}
    ]).to_list(15)

    # 3. Combine with RRF
    rrf_scores = {}
    doc_lookup = {}
    top_v_score = vector_results[0]["vs_score"] if vector_results else 0

    for rank, doc in enumerate(vector_results, 1):
        did = str(doc["_id"]); doc_lookup[did] = doc
        rrf_scores[did] = rrf_scores.get(did, 0) + (1 / (k + rank))

    for rank, doc in enumerate(keyword_results, 1):
        did = str(doc["_id"]); doc_lookup[did] = doc
        rrf_scores[did] = rrf_scores.get(did, 0) + (1 / (k + rank))

    # 4. Filter and Scrape logic
    if not rrf_scores or top_v_score < 0.72:
        print(f"🔍 Low relevance ({top_v_score}). Scraping Live for: {q}")
        live_data = []
        live_data.extend(live_searcher.fetch_online_khabar(q))
        live_data.extend(live_searcher.fetch_ratopati(q))
        
        for item in live_data:
            # --- THE STRICT FILTER ---
            # Only process if search term is in title to avoid unrelated news
            if q.lower() not in item['title'].lower():
                continue

            exists = await db.articles.find_one({"url": item["url"]})
            if not exists:
                meta = ai_engine.extract_metadata(item["title"])
                item.update({
                    "category": meta.get("iptc_type", "General"),
                    "embedding": ai_engine.get_embedding(item["title"]),
                    "created_at": now_utc,
                    "is_live_fetch": True
                })
                res = await db.articles.insert_one(item)
                item["_id"] = str(res.inserted_id)
                did = str(item["_id"])
                doc_lookup[did] = item
                rrf_scores[did] = 2.0  # Force live results to the top

    # 5. Final Sorting
    sorted_ids = sorted(rrf_scores.items(), key=lambda x: x[1], reverse=True)
    final_results = []
    for doc_id, _ in sorted_ids[:12]:
        if doc_id in doc_lookup:
            res = doc_lookup[doc_id]
            res["_id"] = str(res["_id"])
            if not res.get("image_url"):
                res["image_url"] = "https://placehold.co/600x400/e2e8f0/1e293b?text=Lumina+News"
            final_results.append(res)

    return {"results": final_results}
@app.get("/admin/comprehensive-stats")
async def get_admin_comprehensive(user=Depends(get_current_user)):
    try:
        db = get_db()
        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        
        total_articles = await db.articles.count_documents({})
        total_users = await db.users.count_documents({})
        total_clusters = await db.clusters.count_documents({})
        scraped_today = await db.articles.count_documents({"created_at": {"$gte": today_start}})

        sources_list = await db.sources.find({"is_active": True}).to_list(100)
        source_stats = {s.get('name', 'Unknown'): await db.articles.count_documents({
            "source": s.get('name'), "created_at": {"$gte": today_start}
        }) for s in sources_list}

        return {
            "total_articles": total_articles, "total_users": total_users,
            "total_clusters": total_clusters, "scraped_today": scraped_today,
            "health": {"scraped_today": scraped_today, "sources": source_stats}
        }
    except Exception as e:
        print(f"STATS ERROR: {e}")
        return {"total_articles": 0, "total_users": 0, "total_clusters": 0, "scraped_today": 0, "health": {}}
@app.get("/admin/clusters-detailed")
async def get_clusters_detailed(user=Depends(get_current_user)):
    db = get_db()
    # Fetch latest clusters and convert ObjectIDs to strings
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

        # This returns the list to the "try" block
        return [{
            "x": float(vis_dims[i, 0]), 
            "y": float(vis_dims[i, 1]),
            "label": a['title'], 
            "category": a.get('category', 'विविध') 
        } for i, a in enumerate(articles)]

    except Exception as e:
        print(f"Viz Error: {e}")
        return []
@app.post("/history/add")
async def add_to_history(article_id: str, user=Depends(get_current_user)):
    db = get_db()
    
    # Create the history object
    history_item = {
        "user_email": user["email"],
        "article_id": article_id,
        "clicked_at": datetime.utcnow()
    }
    
    # Update if exists (to refresh timestamp) or insert new
    await db.history.update_one(
        {"user_email": user["email"], "article_id": article_id},
        {"$set": history_item},
        upsert=True
    )
    return {"message": "History updated"}

@app.get("/history")
async def get_history(user=Depends(get_current_user)):
    db = get_db()
    
    # 1. Find user's history items (latest first)
    history_records = await db.history.find({"user_email": user["email"]})\
        .sort("clicked_at", -1)\
        .limit(50)\
        .to_list(50)
    
    if not history_records:
        return []

    # 2. Get the actual article details for those history items
    article_ids = [ObjectId(item["article_id"]) for item in history_records]
    articles = await db.articles.find({"_id": {"$in": article_ids}}).to_list(50)
    
    # Map them back together so the frontend gets the article data
    # We turn the articles list into a dictionary for quick lookup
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