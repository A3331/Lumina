from newspaper import Article

url = "https://www.onlinekhabar.com/2024/02/1435000" # Example link
article = Article(url, language='hi') # 'hi' works best for Devanagari density
article.download()
article.parse()

print(f"Title: {article.title}")
print(f"Text Snippet: {article.text[:100]}...")