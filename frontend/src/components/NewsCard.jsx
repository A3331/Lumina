import React from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

// Mapper to translate backend English categories to Display Nepali
const CATEGORY_LABELS = {
  'Politics': 'राजनीति',
  'Sports': 'खेलकुद',
  'Technology': 'प्रविधि',
  'Economy': 'अर्थतन्त्र',
  'Entertainment': 'मनोरञ्जन',
  'Health': 'स्वास्थ्य',
  'General': 'विविध'
};

const NewsCard = ({ article }) => {
  const { token } = useAuth();

  const handleTrackClick = async () => {
    if (!token) return;

    try {
      const articleId = article._id || article.id;
      await axios.post(
        `http://localhost:8000/history/add?article_id=${articleId}`,
        {}, 
        { headers: { Authorization: `Bearer ${token}` } }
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

  // Get display label: check mapper, fallback to original, then "विविध"
  const displayCategory = CATEGORY_LABELS[article.category] || article.category || "विविध";

  return (
    <div className="group bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 flex flex-col h-full">
      <a 
        href={article.url} 
        target="_blank" 
        rel="noopener noreferrer" 
        onClick={handleTrackClick}
        className="flex flex-col h-full no-underline text-inherit"
      >
        {/* Image Container */}
        <div className="relative h-48 overflow-hidden bg-gray-100">
          <img 
            src={article.image_url || "https://placehold.co/600x400/e2e8f0/1e293b?text=Lumina+News"} 
            alt={article.title}
            referrerPolicy="no-referrer" 
            loading="lazy"
            onError={(e) => {
              if (!e.target.src.includes('placehold.co')) {
                e.target.src = "https://placehold.co/600x400/e2e8f0/1e293b?text=Image+Unavailable";
              }
            }}
            className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
          />
          {/* AI Classified Category Badge */}
          <div className="absolute top-4 left-4">
            <span className="bg-blue-600/90 backdrop-blur-sm text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
              {displayCategory}
            </span>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-6 flex flex-col flex-grow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-blue-600 text-xs font-bold px-2 py-0.5 bg-blue-50 rounded-md">
                {article.source}
            </span>
            <span className="text-gray-400 text-[11px]">
              {article.created_at ? formatDate(article.created_at) : ""}
            </span>
          </div>

          <h3 className="text-xl font-bold text-gray-900 mb-3 leading-tight group-hover:text-blue-600 transition-colors line-clamp-2">
            {article.title}
          </h3>

          <p className="text-gray-600 text-sm line-clamp-3 mb-6 flex-grow leading-relaxed">
            {article.content ? article.content.substring(0, 120) + "..." : "विवरण उपलब्ध छैन।"}
          </p>

          <div className="pt-4 border-t border-gray-50 mt-auto flex items-center text-blue-600 font-bold text-sm">
            थप पढ्नुहोस् 
            <span className="ml-2 transform group-hover:translate-x-2 transition-transform duration-300">
                →
            </span>
          </div>
        </div>
      </a>
    </div>
  );
};

export default NewsCard;