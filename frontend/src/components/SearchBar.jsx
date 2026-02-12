import React, { useState } from 'react';
import axios from 'axios';

const SearchBar = ({ onSearchResults, onLoading }) => {
  const [query, setQuery] = useState('');

  const handleSearch = async (e) => {
    // 1. Prevent page reload
    if (e) e.preventDefault();
    
    // 2. Don't search if query is empty
    if (!query.trim()) return;

    onLoading(true);
    try {
      // 3. Use the state 'query' directly
      const response = await axios.get(`http://localhost:8000/search?q=${encodeURIComponent(query)}`);
      
      // 4. Ensure we pass the results array correctly
      // Your backend returns { "results": [...] }
      onSearchResults(response.data.results); 
    } catch (err) {
      console.error("Search failed", err);
      onSearchResults([]); // Show "No news found" on error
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
      
      {/* Search Icon / Button */}
      <button type="submit" className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-500 transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </button>

      {/* Clear Button */}
      {query && (
        <button 
          type="button" 
          onClick={() => { setQuery(''); onSearchResults(null); }}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-600 hover:text-blue-800"
        >
          मिटाउनुहोस् (Clear)
        </button>
      )}
    </form>
  );
};

export default SearchBar;