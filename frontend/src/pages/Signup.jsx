import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

const Signup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    
    // Basic Validation
    if (password.length < 6) {
      alert("पासवर्ड कम्तिमा ६ अक्षरको हुनुपर्छ। (Password must be at least 6 characters)");
      return;
    }

    setLoading(true);
    try {
      await axios.post('http://localhost:8000/auth/signup', { 
        email: email, 
        password: password 
      });

      alert("खाता सफलतापूर्वक सिर्जना गरियो! अब लग-इन गर्नुहोस्। (Account created! Please login.)");
      navigate('/login'); 
    } catch (err) {
      // Handle cases where email might already exist (Status 400 from your backend)
      const errorMsg = err.response?.data?.detail || "दर्ता गर्न सकिएन। (Registration failed)";
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-[80vh] bg-gray-50">
      <form 
        onSubmit={handleSignup} 
        className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-gray-100"
      >
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-gray-900">नयाँ खाता</h2>
          <p className="text-gray-500 mt-2">Lumina News मा जोडिनुहोस्</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">इमेल (Email)</label>
            <input 
              type="email" 
              required 
              placeholder="name@example.com" 
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">पासवर्ड (Password)</label>
            <input 
              type="password" 
              required 
              placeholder="••••••••" 
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className={`w-full mt-8 p-3 rounded-xl font-bold text-white transition ${
            loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200'
          }`}
        >
          {loading ? 'प्रक्रिया हुँदैछ...' : 'खाता बनाउनुहोस्'}
        </button>

        <p className="text-center mt-6 text-gray-600">
          पहिले नै खाता छ? {' '}
          <Link to="/login" className="text-blue-600 font-semibold hover:underline">
            लग-इन गर्नुहोस्
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Signup;