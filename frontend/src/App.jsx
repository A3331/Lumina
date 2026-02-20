// import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
// import { AuthProvider, useAuth } from './context/AuthContext';
// import NewsGrid from './components/NewsGrid';
// import Login from './pages/Login';
// import Signup from './pages/Signup';
// import HistoryPage from './pages/HistoryPage'; 
// import AdminDashboard from './pages/Admin/Dashboard'; // 1. Added Admin Import

// // Navigation Component
// const Navbar = () => {
//   const { user, logout } = useAuth();

//   return (
//     <nav className="bg-white shadow-sm py-4 sticky top-0 z-10">
//       <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
//         <Link to="/" className="text-2xl font-black text-blue-600 tracking-tighter hover:opacity-80">
//           LUMINA NEWS
//         </Link>
        
//         <div className="flex items-center space-x-6">
//           {user ? (
//             <>
//               {/* 2. Admin Link - Visible only to admin@lumina.com */}
//               {user.email === 'admin@lumina.com' && (
//                 <Link 
//                   to="/admin" 
//                   className="text-blue-600 font-bold hover:text-blue-800 transition flex items-center gap-1"
//                 >
//                   Admin Panel
//                 </Link>
//               )}

//               <Link 
//                 to="/history" 
//                 className="text-gray-600 font-medium hover:text-blue-600 transition flex items-center gap-1"
//               >
//                 इतिहास (History)
//               </Link>

//               <span className="text-gray-400 text-sm hidden md:block">|</span>

//               <span className="text-gray-500 text-sm hidden md:block">
//                 नमस्ते, {user.email.split('@')[0]}
//               </span>
              
//               <button 
//                 onClick={logout}
//                 className="text-red-500 font-medium hover:text-red-700 transition"
//               >
//                 Logout
//               </button>
//             </>
//           ) : (
//             <>
//               <Link to="/login" className="text-gray-600 font-medium hover:text-blue-600 transition">
//                 Login
//               </Link>
//               <Link 
//                 to="/signup" 
//                 className="bg-blue-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-blue-700 shadow-sm transition"
//               >
//                 Sign Up
//               </Link>
//             </>
//           )}
//         </div>
//       </div>
//     </nav>
//   );
// };

// function App() {
//   return (
//     <AuthProvider>
//       <Router>
//         <div className="min-h-screen bg-gray-50">
//           <Navbar />
          
//           <main>
//             <Routes>
//               <Route path="/" element={<NewsGrid />} />
//               <Route path="/login" element={<Login />} />
//               <Route path="/signup" element={<Signup />} />
//               <Route path="/history" element={<HistoryPage />} />
              
//               {/* 3. Added the Admin Route */}
//               <Route path="/admin" element={<AdminDashboard />} />
//             </Routes>
//           </main>
          
//           <footer className="mt-20 py-10 bg-white border-t border-gray-200 text-center text-gray-400 text-sm">
//             © 2026 Lumina Nepali AI News Engine | Developed in Nepal 🇳🇵
//           </footer>
//         </div>
//       </Router>
//     </AuthProvider>
//   );
// }

// export default App;

import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import NewsGrid from './components/NewsGrid';
import Login from './pages/Login';
import Signup from './pages/Signup';
import HistoryPage from './pages/HistoryPage'; 
import AdminDashboard from './pages/Admin/Dashboard'; 

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-white shadow-sm py-4 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-black text-blue-600 tracking-tighter hover:opacity-80">
          LUMINA NEWS
        </Link>
        
        <div className="flex items-center space-x-6">
          {user ? (
            <>
              {/* HARDCODED ADMIN CHECK */}
              {user.email === 'sapen@admin.com' && (
                <Link 
                  to="/admin" 
                  className="text-blue-600 font-bold hover:text-blue-800 transition flex items-center gap-1"
                >
                  Admin Panel
                </Link>
              )}

              <Link 
                to="/history" 
                className="text-gray-600 font-medium hover:text-blue-600 transition flex items-center gap-1"
              >
                इतिहास (History)
              </Link>

              <span className="text-gray-400 text-sm hidden md:block">|</span>

              <span className="text-gray-500 text-sm hidden md:block">
                नमस्ते, {user.email.split('@')[0]}
              </span>
              
              <button 
                onClick={logout}
                className="text-red-500 font-medium hover:text-red-700 transition"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-600 font-medium hover:text-blue-600 transition">
                Login
              </Link>
              <Link 
                to="/signup" 
                className="bg-blue-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-blue-700 shadow-sm transition"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<NewsGrid />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;