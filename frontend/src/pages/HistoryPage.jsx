import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import NewsCard from '../components/NewsCard';
import { Link } from 'react-router-dom';

const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token, user } = useAuth();

  useEffect(() => {
    const fetchHistory = async () => {
      if (!token) return;
      
      setLoading(true);
      try {
        const res = await axios.get('http://localhost:8000/history', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setHistory(res.data);
      } catch (err) {
        console.error("Error fetching history:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [token]);

  // Protection: If guest tries to access via URL
  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">कृपया पहिले लग-इन गर्नुहोस्</h2>
        <p className="text-gray-500 mb-8">आफ्नो इतिहास हेर्नको लागि खातामा प्रवेश गर्न आवश्यक छ।</p>
        <Link to="/login" className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg">
          Login Page
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            तपाईंले पढ्नुभएका समाचारहरू
          </h2>
          <p className="text-gray-500 mt-1">तपाईंको भर्खरको गतिविधि</p>
        </div>
        <Link to="/" className="text-blue-600 font-semibold hover:underline">
          ← फिडमा फर्कनुहोस्
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 bg-gray-200 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : history.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {history.map((article) => (
            <NewsCard key={article._id} article={article} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
          <div className="text-5xl mb-4">📖</div>
          <p className="text-gray-500 text-lg">तपाईंले अहिलेसम्म कुनै समाचार पढ्नुभएको छैन।</p>
          <Link to="/" className="mt-4 inline-block text-blue-600 font-bold">
            समाचार पढ्न सुरु गर्नुहोस्
          </Link>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;