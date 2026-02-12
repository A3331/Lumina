import numpy as np
from sklearn.manifold import TSNE
from .database import get_db

async def generate_cluster_viz_data():
    db = get_db()
    # Fetch recent articles that have embeddings
    cursor = db.articles.find({"embedding": {"$exists": True}}).sort("created_at", -1).limit(200)
    articles = await cursor.to_list(length=200)
    
    if len(articles) < 10:
        return []

    embeddings = np.array([a['embedding'] for a in articles])
    
    # Perplexity should be smaller than the number of points (as per Fig. 5a logic)
    tsne = TSNE(n_components=2, perplexity=min(30, len(articles)-1), init='pca', learning_rate='auto')
    vis_coords = tsne.fit_transform(embeddings)
    
    response_data = []
    for i, a in enumerate(articles):
        response_data.append({
            "x": float(vis_coords[i, 0]),
            "y": float(vis_coords[i, 1]),
            "title": a['title'][:50] + "...",
            "category": a.get('category', 'General'),
            "id": str(a['_id'])
        })
    return response_data