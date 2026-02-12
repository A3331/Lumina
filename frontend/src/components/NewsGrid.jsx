import { useEffect, useState } from 'react';
import axios from 'axios';
import NewsCard from './NewsCard';
import SearchBar from './SearchBar'; // Import the new SearchBar

const categories = [
  { id: 'all', label: 'सबै (All)', value: null },
  { id: 'politics', label: 'राजनीति', value: 'Politics' }, // Changed from 'राजनीति'
  { id: 'sports', label: 'खेलकुद', value: 'Sports' },
  { id: 'tech', label: 'प्रविधि', value: 'Technology' },
  { id: 'economy', label: 'अर्थतन्त्र', value: 'Economy' },
  { id: 'entertainment', label: 'मनोरञ्जन', value: 'Entertainment' },
  { id: 'health', label: 'स्वास्थ्य', value: 'Health' },
];
const NewsGrid = () => {
  const [news, setNews] = useState([]);
  const [searchResults, setSearchResults] = useState(null); // Track AI search results
  const [loading, setLoading] = useState(true);
  const [activeCat, setActiveCat] = useState(null);

  // Fetch News based on Category
  useEffect(() => {
    const fetchNews = async () => {
      // If we are searching, don't trigger the category fetch
      if (searchResults) return;

      setLoading(true);
      try {
        const url = activeCat 
          ? `http://localhost:8000/news?category=${activeCat}` 
          : 'http://localhost:8000/news';
          
        const response = await axios.get(url);
        setNews(response.data);
      } catch (error) {
        console.error("Error fetching news:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [activeCat, searchResults]);

  // Determine which news to show
  const displayNews = searchResults || news;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      
      {/* 1. AI Search Bar Section */}
      <SearchBar 
        onSearchResults={(results) => setSearchResults(results)} 
        onLoading={(l) => setLoading(l)} 
      />

      {/* 2. Category Toggles (Hidden if search is active to keep focus) */}
      {!searchResults && (
        <div className="flex overflow-x-auto space-x-2 mb-8 pb-2 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.value)}
              className={`px-6 py-2 rounded-full whitespace-nowrap font-medium transition ${
                activeCat === cat.value
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* 3. Dynamic Title */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold border-l-4 border-blue-600 pl-3">
          {searchResults 
            ? 'खोजिएको नतिजा (Search Results)' 
            : activeCat ? `${activeCat} समाचार` : 'ताजा समाचार (Trending News)'
          }
        </h2>
        
        {searchResults && (
          <button 
            onClick={() => setSearchResults(null)}
            className="text-blue-600 font-bold hover:underline"
          >
            फिडमा फर्कनुहोस् (Back to Feed)
          </button>
        )}
      </div>

      {/* 4. The Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 bg-gray-200 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : displayNews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayNews.map((article) => (
            <NewsCard key={article._id || article.id} article={article} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
          <p className="text-gray-400 text-lg">
            कुनै समाचार भेटिएन। (No news found)
          </p>
          <button 
            onClick={() => {setSearchResults(null); setActiveCat(null);}}
            className="mt-4 text-blue-600 font-bold"
          >
            सबै समाचार हेर्नुहोस्
          </button>
        </div>
      )}
    </div>
  );
};

export default NewsGrid;