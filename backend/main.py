# import numpy as np
# import asyncio
# from datetime import timedelta, datetime
# from contextlib import asynccontextmanager
# from bson import ObjectId
# from sklearn.cluster import AgglomerativeClustering
# from apscheduler.schedulers.background import BackgroundScheduler

# from fastapi import FastAPI, HTTPException, Query, BackgroundTasks, Depends, Request, Body
# from fastapi.middleware.cors import CORSMiddleware
# from pydantic import BaseModel, EmailStr
# from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm

# # --- INTERNAL IMPORTS ---
# from database import get_db
# from ai_engine import NepaliAIEngine
# from ingestor import NepaliIngestor
# from auth_utils import hash_password, verify_password, create_access_token, decode_access_token
# from sklearn.manifold import TSNE

# # --- 1. PYDANTIC MODELS ---
# class UserAuth(BaseModel):
#     email: EmailStr
#     password: str

# class SourceUpdate(BaseModel):
#     is_active: bool

# # --- 2. AUTH CONFIG & DEPENDENCY ---
# oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# async def get_current_user(token: str = Depends(oauth2_scheme)):
#     payload = decode_access_token(token)
#     if not payload:
#         raise HTTPException(status_code=401, detail="Invalid or expired token")
#     db = get_db()
#     user = await db.users.find_one({"email": payload["sub"]})
#     if not user:
#         raise HTTPException(status_code=401, detail="User not found")
#     return user

# # --- 3. SCRAPER & CLUSTERING LOGIC ---

# async def perform_clustering_logic():
#     db = get_db()
#     ai = NepaliAIEngine()
#     print(f"--- 🧩 [{datetime.now()}] Starting Clustering Job ---")
    
#     recent_time = datetime.utcnow() - timedelta(days=2)
#     articles = await db.articles.find({
#         "cluster_id": None,
#         "created_at": {"$gte": recent_time}
#     }).to_list(1000)
    
#     if len(articles) < 3: return

#     vectors = np.array([a['embedding'] for a in articles])
#     model = AgglomerativeClustering(n_clusters=None, distance_threshold=0.25, metric='cosine', linkage='average')
#     labels = model.fit_predict(vectors)
    
#     grouped = {}
#     for idx, label in enumerate(labels):
#         if label not in grouped: grouped[label] = []
#         grouped[label].append(articles[idx])
        
#     for label, group in grouped.items():
#         if len(group) < 2: continue
        
#         group_texts = [a['content'] for a in group if a.get('content')]
#         summary = ai.summarize_cluster(group_texts)
#         meta = ai.extract_metadata(summary) 
        
#         cluster_doc = {
#             "summary": summary,
#             "title": group[0]['title'],
#             "keywords": meta.get("keywords", []),    
#             "iptc_type": meta.get("iptc_type", "General"),
#             "category": meta.get("iptc_type"), 
#             "article_count": len(group),
#             "image_url": next((a['image_url'] for a in group if a.get('image_url')), None),
#             "articles": [{"id": str(a['_id']), "title": a['title'], "source": a['source']} for a in group],
#             "created_at": datetime.utcnow()
#         }
        
#         res = await db.clusters.insert_one(cluster_doc)
#         await db.articles.update_many(
#             {"_id": {"$in": [a['_id'] for a in group]}}, 
#             {"$set": {"cluster_id": str(res.inserted_id)}}
#         )
#     print("--- ✅ Clustering Completed ---")

# async def trending_refresh_job():
#     db = get_db()
#     ingestor = NepaliIngestor(db)
#     print(f"--- 🚀 [{datetime.now()}] Scraper Cycle Started ---")
    
#     # 1. Run the actual scrape (pulls active sources from DB automatically)
#     await ingestor.fetch_trending_nepal_news() 
    
#     # 2. Update 'last_scraped' for ACTIVE sources
#     now_str = datetime.now().strftime("%Y-%m-%d %I:%M %p")
#     await db.sources.update_many(
#         {"is_active": True}, 
#         {"$set": {"last_scraped": now_str}}
#     )
    
#     # 3. Run clustering
#     await perform_clustering_logic()

# async def run_scraper_in_background():
#     await asyncio.sleep(1) 
#     await trending_refresh_job()

# # --- 4. LIFESPAN ---

# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     scheduler = BackgroundScheduler()
#     # Runs every 4 hours automatically
#     scheduler.add_job(trending_refresh_job, 'interval', hours=4)
#     scheduler.start()
    
#     # Fire initial scrape on startup
#     asyncio.create_task(run_scraper_in_background())
    
#     yield
#     scheduler.shutdown()

# app = FastAPI(title="Lumina Nepali News API", lifespan=lifespan)

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# # --- 5. AUTH & SOURCE ROUTES ---

# @app.post("/auth/login")
# async def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends()):
#     db = get_db()
#     email, password = None, None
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

# # --- SOURCE MANAGEMENT ---

# @app.get("/admin/sources")
# async def get_sources(user=Depends(get_current_user)):
#     db = get_db()
#     sources = await db.sources.find().to_list(100)
#     for s in sources: s["_id"] = str(s["_id"])
#     return sources

# @app.patch("/admin/sources/{source_id}")
# async def toggle_source(source_id: str, update: SourceUpdate, user=Depends(get_current_user)):
#     db = get_db()
#     await db.sources.update_one(
#         {"_id": ObjectId(source_id)}, 
#         {"$set": {"is_active": update.is_active}}
#     )
#     return {"status": "updated"}

# @app.delete("/admin/sources/{source_id}")
# async def delete_source(source_id: str, user=Depends(get_current_user)):
#     db = get_db()
#     await db.sources.delete_one({"_id": ObjectId(source_id)})
#     return {"status": "deleted"}

# # --- 6. ADMIN & ACTION ROUTES ---

# @app.post("/scrape-now")
# async def trigger_scrape(background_tasks: BackgroundTasks, user=Depends(get_current_user)):
#     background_tasks.add_task(trending_refresh_job)
#     return {"message": "Scraper started in background"}

# @app.get("/admin/comprehensive-stats")
# async def get_admin_comprehensive(user=Depends(get_current_user)):
#     db = get_db()
#     stats = {
#         "total_articles": await db.articles.count_documents({}),
#         "total_users": await db.users.count_documents({}),
#         "total_clusters": await db.clusters.count_documents({}),
#     }
#     return {"health": stats}

# # --- 7. NEWS ROUTES ---

# @app.get("/news")
# async def get_news(category: str = Query(None), limit: int = 20):
#     db = get_db()
#     query = {"category": category} if category else {}
#     articles = await db.articles.find(query).sort("created_at", -1).limit(limit).to_list(limit)
#     for a in articles:
#         a["_id"] = str(a["_id"])
#         if "embedding" in a: del a["embedding"]
#     return articles

# @app.get("/admin/cluster-viz")
# async def get_cluster_viz_data(user=Depends(get_current_user)):
#     db = get_db()
#     articles = await db.articles.find({"embedding": {"$exists": True}}).limit(100).to_list(100)
#     if len(articles) < 5: return []
    
#     embeddings = np.array([a['embedding'] for a in articles])
#     tsne = TSNE(n_components=2, perplexity=min(30, len(articles)-1), random_state=42)
#     vis_dims = tsne.fit_transform(embeddings)

#     return [{
#         "x": float(vis_dims[i, 0]), "y": float(vis_dims[i, 1]),
#         "label": a['title'], "category": a.get('category', 'General')
#     } for i, a in enumerate(articles)]

# @app.post("/admin/sources")
# async def add_source(source: dict = Body(...), user=Depends(get_current_user)):
#     db = get_db()
#     # Clean the incoming data
#     new_doc = {
#         "name": source.get("name"),
#         "url": source.get("url"),
#         "is_active": True,
#         "last_scraped": "Never",
#         "created_at": datetime.utcnow()
#     }
#     result = await db.sources.insert_one(new_doc)
#     new_doc["_id"] = str(result.inserted_id)
#     return new_doc

# # --- ADD THIS TO main.py ---

# @app.get("/search")
# async def search_api(q: str = Query(...)):
#     """
#     Explicitly named /search to match your frontend request.
#     """
#     db = get_db()
#     ai = NepaliAIEngine()
    
#     print(f"🔍 AI Search Query received: {q}")
    
#     try:
#         # 1. Convert text query to vector
#         query_vec = ai.get_embedding(q)
        
#         # 2. MongoDB Vector Search Pipeline
#         pipeline = [
#             {
#                 "$vectorSearch": {
#                     "index": "vector_index", # MUST match Atlas UI Index Name
#                     "path": "embedding",
#                     "queryVector": query_vec,
#                     "numCandidates": 50,
#                     "limit": 10
#                 }
#             },
#             {
#                 "$addFields": {
#                     "score": {"$meta": "vectorSearchScore"}
#                 }
#             },
#             {
#                 "$project": {"embedding": 0} # Don't send heavy vectors to React
#             }
#         ]
        
#         results = await db.articles.aggregate(pipeline).to_list(10)
        
#         # Convert ObjectIDs to strings for JSON
#         for r in results:
#             r["_id"] = str(r["_id"])
            
#         return {"results": results}
        
#     except Exception as e:
#         print(f"❌ Search Error: {e}")
#         raise HTTPException(status_code=500, detail=str(e))
    
import asyncio
import numpy as np
from datetime import timedelta, datetime
from typing import Annotated, List, Optional
from contextlib import asynccontextmanager
from sklearn.manifold import TSNE
import numpy as np

from fastapi import FastAPI, HTTPException, Query, BackgroundTasks, Depends, Request, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, BeforeValidator, Field
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from bson import ObjectId
from sklearn.cluster import AgglomerativeClustering
from sklearn.manifold import TSNE
from apscheduler.schedulers.background import BackgroundScheduler

# --- INTERNAL IMPORTS ---
# Ensure these files exist in your directory
from database import get_db
from ai_engine import NepaliAIEngine
from ingestor import NepaliIngestor
from auth_utils import hash_password, verify_password, create_access_token, decode_access_token

# --- 1. PYDANTIC & MONGO CONFIG ---

# This helper converts MongoDB's ObjectId to a string so FastAPI can return it as JSON
PyObjectId = Annotated[str, BeforeValidator(str)]

class UserAuth(BaseModel):
    email: EmailStr
    password: str

class SourceUpdate(BaseModel):
    is_active: bool

class ArticleResponse(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    title: str
    content: Optional[str] = None
    source: Optional[str] = None
    category: Optional[str] = None
    url: Optional[str] = None
    image_url: Optional[str] = None     # <--- ADD THIS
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
    print(f"--- 🧩 [{datetime.now()}] Starting Clustering Job ---")
    
    recent_time = datetime.utcnow() - timedelta(days=2)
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
            "image_url": next((a['image_url'] for a in group if a.get('image_url')), None),
            "articles": [{"id": str(a['_id']), "title": a['title'], "source": a['source']} for a in group],
            "created_at": datetime.utcnow()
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
    
    await ingestor.fetch_trending_nepal_news() 
    
    now_str = datetime.now().strftime("%Y-%m-%d %I:%M %p")
    await db.sources.update_many(
        {"is_active": True}, 
        {"$set": {"last_scraped": now_str}}
    )
    
    await perform_clustering_logic()

# --- 4. LIFESPAN & APP SETUP ---

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Setup Scheduler
    scheduler = BackgroundScheduler()
    scheduler.add_job(lambda: asyncio.run(trending_refresh_job()), 'interval', hours=4)
    scheduler.start()
    
    # Run initial scrape in background
    asyncio.create_task(trending_refresh_job())
    
    yield
    scheduler.shutdown()

app = FastAPI()

# Allow your React frontend (localhost:5173) to talk to your FastAPI backend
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
    
    # Just to be 100% safe
    for a in articles:
        if not a.get("image_url"):
            a["image_url"] = "https://placehold.co/600x400/e2e8f0/1e293b?text=Lumina+News"
            
    return articles

@app.get("/search")
async def search_api(q: str = Query(...)):
    db = get_db()
    ai = NepaliAIEngine()
    
    try:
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
        for r in results: r["_id"] = str(r["_id"])
            
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- ADMIN ROUTES ---

@app.get("/admin/sources")
async def get_sources(user=Depends(get_current_user)):
    db = get_db()
    sources = await db.sources.find().to_list(100)
    for s in sources: s["_id"] = str(s["_id"])
    return sources

@app.post("/scrape-now")
async def trigger_scrape(background_tasks: BackgroundTasks, user=Depends(get_current_user)):
    background_tasks.add_task(trending_refresh_job)
    return {"message": "Scraper started in background"}

@app.get("/admin/comprehensive-stats")
async def get_admin_comprehensive(user=Depends(get_current_user)):
    try:
        db = get_db()
        
        # 1. Get Today's Start (UTC)
        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        
        # 2. Basic Counts (with defaults to prevent None errors)
        total_articles = await db.articles.count_documents({}) or 0
        total_users = await db.users.count_documents({}) or 0
        total_clusters = await db.clusters.count_documents({}) or 0
        
        # 3. Scraped Today
        scraped_today = await db.articles.count_documents({"created_at": {"$gte": today_start}}) or 0

        # 4. Source Breakdown Logic
        sources_list = await db.sources.find({"is_active": True}).to_list(100)
        source_stats = {}
        for s in sources_list:
            name = s.get('name', 'Unknown')
            count = await db.articles.count_documents({
                "source": name,
                "created_at": {"$gte": today_start}
            })
            source_stats[name] = count

        return {
            "total_articles": total_articles,
            "total_users": total_users,
            "total_clusters": total_clusters,
            "scraped_today": scraped_today,
            "health": {
                "scraped_today": scraped_today,
                "sources": source_stats
            }
        }
    except Exception as e:
        print(f"CRITICAL STATS ERROR: {e}")
        # Return a valid object even if the database fails
        return {
            "total_articles": 0, "total_users": 0, "total_clusters": 0, "scraped_today": 0,
            "health": {"scraped_today": 0, "sources": {}}
        }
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
    # Get articles that have embeddings
    articles = await db.articles.find({"embedding": {"$exists": True}}).limit(100).to_list(100)
    
    if len(articles) < 5:
        return [] # Not enough data to visualize yet

    try:
        embeddings = np.array([a['embedding'] for a in articles])
        # Simple T-SNE for 2D visualization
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