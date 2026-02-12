import numpy as np
from sklearn.cluster import AgglomerativeClustering
from sklearn.metrics.pairwise import cosine_similarity
from database import get_db
import datetime

class NewsClusterer:
    def __init__(self):
        self.db = get_db()
        self.threshold = 0.45  # Adjust this: Lower = more strict, Higher = loose groups

    def run_clustering(self):
        # 1. Get recent unclustered articles (e.g., last 24 hours)
        yesterday = datetime.datetime.utcnow() - datetime.timedelta(hours=24)
        docs = list(self.db.articles.find({
            "created_at": {"$gte": yesterday},
            "cluster_id": None
        }))

        if len(docs) < 2:
            return print("Not enough new articles to cluster.")

        # 2. Extract embeddings into a matrix
        embeddings = np.array([d['embedding'] for d in docs])

        # 3. Perform Agglomerative Clustering
        # We don't tell it how many clusters; it decides based on 'distance_threshold'
        model = AgglomerativeClustering(
            n_clusters=None,
            metric='cosine',
            linkage='average',
            distance_threshold=self.threshold
        )
        
        cluster_labels = model.fit_predict(embeddings)

        # 4. Update Database with Cluster IDs
        for i, label in enumerate(cluster_labels):
            # Create a unique cluster ID for today
            unique_cluster_id = f"{datetime.date.today()}_c{label}"
            
            self.db.articles.update_one(
                {"_id": docs[i]["_id"]},
                {"$set": {"cluster_id": unique_cluster_id}}
            )
        
        print(f"✅ Grouped {len(docs)} articles into {len(set(cluster_labels))} clusters.")