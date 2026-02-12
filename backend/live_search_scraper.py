import requests
from bs4 import BeautifulSoup
from datetime import datetime, timezone

class LiveNewsSearcher:
    def __init__(self):
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }

    def fetch_online_khabar(self, query):
        search_url = f"https://www.onlinekhabar.com/?s={query}"
        results = []
        try:
            resp = requests.get(search_url, headers=self.headers, timeout=10)
            soup = BeautifulSoup(resp.text, 'html.parser')
            # Search results are wrapped in 'ok-news-post'
            articles = soup.select('.ok-news-post')
            
            for art in articles[:8]:
                title_tag = art.select_one('.ok-post-title a')
                img_tag = art.select_one('.ok-post-image img')
                # OnlineKhabar often uses data-src for lazy loading
                img_url = img_tag.get('data-src') or img_tag.get('src') if img_tag else None
                
                if title_tag:
                    results.append({
                        "title": title_tag.get_text(strip=True),
                        "url": title_tag['href'],
                        "image_url": img_url,
                        "source": "Online Khabar",
                        "created_at": datetime.now(timezone.utc).isoformat()
                    })
        except Exception as e:
            print(f"OnlineKhabar Error: {e}")
        return results

    def fetch_ratopati(self, query):
        search_url = f"https://www.ratopati.com/search?query={query}"
        results = []
        try:
            resp = requests.get(search_url, headers=self.headers, timeout=10)
            soup = BeautifulSoup(resp.text, 'html.parser')
            # Ratopati search items use 'row' or 'item' inside the result container
            articles = soup.select('.item-content') or soup.select('.rb-post')
            
            for art in articles[:8]:
                title_tag = art.find('a')
                img_tag = art.find('img')
                img_url = img_tag.get('src') if img_tag else None
                
                if title_tag:
                    href = title_tag['href']
                    full_url = href if href.startswith('http') else f"https://www.ratopati.com{href}"
                    results.append({
                        "title": title_tag.get_text(strip=True),
                        "url": full_url,
                        "image_url": img_url,
                        "source": "Ratopati",
                        "created_at": datetime.now(timezone.utc).isoformat()
                    })
        except Exception as e:
            print(f"Ratopati Error: {e}")
        return results