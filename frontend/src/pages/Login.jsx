import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // OAuth2 expects "username" and "password" in x-www-form-urlencoded format
    const formData = new URLSearchParams();
    formData.append('username', email); // FastAPI OAuth2 uses 'username' field
    formData.append('password', password);

    try {
      const res = await axios.post('http://localhost:8000/auth/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const userEmail = res.data.email;
      const userToken = res.data.access_token;

      // 1. Save user info and token globally
      login({ email: userEmail }, userToken);
      
      alert("स्वागत छ! (Welcome back!)");

      // 2. REDIRECT LOGIC: Redirect based on identity
      if (userEmail === 'admin@lumina.com') {
        navigate('/admin'); // Go to Admin Dashboard
      } else {
        navigate('/');      // Go to News Dashboard
      }

    } catch (err) {
      if (err.response?.status === 401) {
        alert("गलत इमेल वा पासवर्ड। (Incorrect email or password)");
      } else if (err.response?.status === 422) {
        alert("पठाएको डाटा ढाँचा मिलेन। (Data format error 422)");
      } else {
        alert("सर्भरमा जडान हुन सकेन। (Could not connect to server)");
      }
      console.error(err.response?.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-[80vh] bg-gray-50">
      <form onSubmit={handleLogin} className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-gray-100">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-gray-900">Lumina News</h2>
          <p className="text-gray-500 mt-2">आफ्नो खातामा प्रवेश गर्नुहोस्</p>
        </div>
        <div className="space-y-4">
          <input 
            type="email" 
            required
            placeholder="इमेल (Email)" 
            className="w-full p-3 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            onChange={(e) => setEmail(e.target.value)}
          />
          <input 
            type="password" 
            required
            placeholder="पासवर्ड (Password)" 
            className="w-full p-3 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button 
          type="submit"
          disabled={loading}
          className={`w-full mt-8 p-3 rounded-xl font-bold text-white transition ${loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
          {loading ? 'प्रक्रिया हुँदैछ...' : 'प्रवेश गर्नुहोस्'}
        </button>
        <p className="text-center mt-6 text-gray-600">
          खाता छैन? <Link to="/signup" className="text-blue-600 font-semibold hover:underline">नयाँ बनाउनुहोस्</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;