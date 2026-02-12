import React from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const NewsCard = ({ article }) => {
  const { token } = useAuth();

  // Changed (e) to () since 'e' wasn't used, fixing the ESLint error
  const handleTrackClick = async () => {
    if (!token) return;

    try {
      // Use article._id (MongoDB default) or article.id
      const articleId = article._id || article.id;
      
      await axios.post(
        `http://localhost:8000/history/add?article_id=${articleId}`,
        {}, 
        { 
          headers: { Authorization: `Bearer ${token}` } 
        }
      );
    } catch (err) {
      console.error("Failed to track click history:", err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString('ne-NP', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <div className="group bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 flex flex-col h-full">
      <a 
        href={article.url} 
        target="_blank" 
        rel="noopener noreferrer" 
        onClick={handleTrackClick}
        className="flex flex-col h-full no-underline text-inherit"
      >
        <div className="relative h-48 overflow-hidden bg-gray-100">
          <img 
            src={article.image_url || "https://placehold.co/600x400/e2e8f0/1e293b?text=Lumina+News"} 
            alt={article.title}
            referrerPolicy="no-referrer" 
            loading="lazy"
            onError={(e) => {
              // We use 'e' here for the image fallback, so ESLint won't complain here
              if (!e.target.src.includes('placehold.co')) {
                e.target.src = "https://placehold.co/600x400/e2e8f0/1e293b?text=Image+Unavailable";
              }
            }}
            className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute top-4 left-4">
            <span className="bg-blue-600/90 backdrop-blur-sm text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase">
              {article.category || "विविध"}
            </span>
          </div>
        </div>

        <div className="p-6 flex flex-col flex-grow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-blue-600 text-xs font-bold">{article.source}</span>
            <span className="text-gray-400 text-[11px]">
              {article.created_at ? formatDate(article.created_at) : ""}
            </span>
          </div>

          <h3 className="text-xl font-bold text-gray-900 mb-3 leading-tight group-hover:text-blue-600 transition-colors">
            {article.title}
          </h3>

          <p className="text-gray-600 text-sm line-clamp-3 mb-6 flex-grow">
            {article.content ? article.content.substring(0, 120) + "..." : "विवरण उपलब्ध छैन।"}
          </p>

          <div className="pt-4 border-t border-gray-50 mt-auto flex items-center text-blue-600 font-bold text-sm">
            थप पढ्नुहोस् <span className="ml-2 transform group-hover:translate-x-2 transition-transform">→</span>
          </div>
        </div>
      </a>
    </div>
  );
};

export default NewsCard;