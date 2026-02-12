import sys
import os
import asyncio

# 1. Point Python to your backend folder
current_dir = os.path.dirname(os.path.abspath(__file__))
backend_path = os.path.join(current_dir, "backend")

if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

# 2. Debugging check to be 100% sure
print(f"📂 Looking inside: {backend_path}")
if not os.path.exists(os.path.join(backend_path, "database.py")):
    print("❌ Error: database.py NOT found in the 'backend' folder!")
    sys.exit(1)

# 3. Import from the backend modules
try:
    from database import get_db
    from main import trending_refresh_job
    print("✅ Modules found and imported!")
except ImportError as e:
    print(f"❌ Import failed: {e}")
    sys.exit(1)

async def clean_and_scrape():
    print("\n--- 🧹 Starting Database Cleanup ---")
    db = get_db()
    
    # Using your specific collections
    res_articles = await db.articles.delete_many({})
    res_clusters = await db.clusters.delete_many({})
    
    print(f"🗑️ Deleted {res_articles.deleted_count} old articles.")
    print(f"🗑️ Deleted {res_clusters.deleted_count} old clusters.")
    
    print("--- 🚀 Triggering Fresh Scrape ---")
    # This calls the function in your main.py that runs the scrapers
    await trending_refresh_job()
    print("--- ✨ All Done! Your database is reset and re-scraped. ---")

if __name__ == "__main__":
    asyncio.run(clean_and_scrape())