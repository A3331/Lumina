import React, { useState } from 'react';
import axios from 'axios';

const SearchBar = ({ onSearchResults, onLoading }) => {
  const [query, setQuery] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    onLoading(true);
    try {
      // 1. Safely encode the query to handle Nepali text and spaces
      // 2. Pass the results up to the parent using the provided prop
      const response = await axios.get(`http://localhost:8000/search?q=${encodeURIComponent(query)}`);
      onSearchResults(response.data.results);
      
    } catch (error) {
      console.error("Search failed:", error);
      alert("खोज गर्दा समस्या भयो। (Search failed)");
    } finally {
      onLoading(false);
    }
  };

  return (
    <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto mb-10">
      <input
        type="text"
        placeholder="AI सँग समाचार खोज्नुहोस्... (Search news with AI)"
        className="w-full p-4 pl-12 bg-white rounded-2xl shadow-sm border border-gray-100 outline-none focus:ring-2 focus:ring-blue-500 transition-all text-gray-700"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button type="submit" className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </button>
      {query && (
        <button 
          type="button" 
          onClick={() => { setQuery(''); onSearchResults(null); }}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-600 hover:underline"
        >
          Clear
        </button>
      )}
    </form>
  );
};

export default SearchBar;