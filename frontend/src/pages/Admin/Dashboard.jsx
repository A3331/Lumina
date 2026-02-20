// // import React, { useState, useEffect, useCallback } from 'react';
// // import axios from 'axios';
// // import { useAuth } from '../../context/AuthContext';
// // import ClusterViz from './ClusterViz';
// // import { 
// //     FiRefreshCcw, FiDatabase, FiUsers, FiFileText, 
// //     FiCheckCircle, FiAlertCircle, FiTrendingUp 
// // } from 'react-icons/fi';



// // const AdminDashboard = () => {
    
// //     // FIX: Initialize with default structure to prevent "undefined" crashes on first render
// //     const [stats, setStats] = useState({
// //         total_articles: 0,
// //         total_users: 0,
// //         scraped_today: 0,
// //         health: {
// //             scraped_today: 0,
// //             sources: {}
// //         }
// //     });
// //     const [clusters, setClusters] = useState([]);
// //     const [loading, setLoading] = useState(true);
// //     const [isScraping, setIsScraping] = useState(false);
// //     const { token } = useAuth();

// //     const fetchAdminData = useCallback(async () => {
// //         if (!token) return;
// //         try {
// //             setLoading(true);
// //             const [statsRes, clusterRes] = await Promise.all([
// //                 axios.get('http://localhost:8000/admin/comprehensive-stats', { headers: { Authorization: `Bearer ${token}` } }),
// //                 axios.get('http://localhost:8000/admin/clusters-detailed', { headers: { Authorization: `Bearer ${token}` } })
// //             ]);
            
// //             // Ensure we have a fallback health object if backend doesn't send it
// //             const data = statsRes.data;
// //             if (!data.health) {
// //                 data.health = { scraped_today: data.scraped_today || 0, sources: {} };
// //             }
            
// //             setStats(data);
// //             setClusters(clusterRes.data || []);
// //         } catch (err) {
// //             console.error("Dashboard Load Error:", err);
// //         } finally {
// //             setLoading(false);
// //         }
// //     }, [token]);

// //     useEffect(() => { fetchAdminData(); }, [fetchAdminData]);

// //     const handleScrape = async () => {
// //         if (!window.confirm("Trigger system-wide scrape? This will re-index current news.")) return;
// //         setIsScraping(true);
// //         try {
// //             await axios.post('http://localhost:8000/admin/refresh-now', {}, { 
// //                 headers: { Authorization: `Bearer ${token}` } 
// //             });
// //             alert("Scraper triggered successfully!");
// //             fetchAdminData(); 
// //         } catch (err) {
// //             console.error("Scraper trigger failed:", err);
// //         } finally {
// //             setIsScraping(false);
// //         }
// //     };

// //     if (loading) return (
// //         <div className="min-h-screen flex flex-col items-center justify-center space-y-4 bg-gray-50">
// //             <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
// //             <p className="text-gray-500 font-medium animate-pulse">Syncing Engine Metrics...</p>
// //         </div>
// //     );

// //     return (
// //         <div className="p-4 md:p-8 space-y-8 bg-gray-50 min-h-screen font-sans antialiased text-slate-900">
            
// //             {/* --- HEADER --- */}
// //             <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
// //                 <div>
// //                     <h1 className="text-3xl font-black tracking-tight text-slate-900">Control Center</h1>
// //                     <p className="text-slate-500 text-sm font-medium">System Health & AI Analytics Overview</p>
// //                 </div>
// //                 <div className="flex gap-3">
// //                     <button 
// //                         onClick={fetchAdminData} 
// //                         className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
// //                     >
// //                         <FiRefreshCcw className={loading ? "animate-spin" : ""} />
// //                     </button>
// //                     <button 
// //                         onClick={handleScrape} 
// //                         disabled={isScraping}
// //                         className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold shadow-lg transition-all active:scale-95 ${
// //                             isScraping ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 text-white'
// //                         }`}
// //                     >
// //                         {isScraping ? 'Processing...' : <><FiRefreshCcw /> Run Manual Scrape</>}
// //                     </button>
// //                 </div>
// //             </header>

// //             {/* --- TOP METRICS GRID --- */}
// //             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
// //                 {/* FIX: Using optional chaining and fallback structure */}
// //                 <StatCard icon={<FiFileText/>} title="Articles Today" value={stats?.health?.scraped_today ?? stats?.scraped_today} color="text-blue-600" />
// //                 <StatCard icon={<FiDatabase/>} title="Total Indexed" value={stats?.total_articles} color="text-purple-600" />
// //                 <StatCard icon={<FiUsers/>} title="Active Users" value={stats?.total_users || 0} color="text-emerald-600" />
// //                 <StatCard icon={<FiTrendingUp/>} title="Clustered Events" value={clusters?.length || 0} color="text-orange-600" />
// //             </div>

// //             {/* --- VISUALIZATION SECTION --- */}
// //             <section className="grid grid-cols-1 xl:grid-cols-3 gap-8">
// //                 <div className="xl:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
// //                     <div className="flex items-center justify-between mb-6">
// //                         <h3 className="font-bold text-lg">Semantic Embedding Map</h3>
// //                         <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">t-SNE Dimensionality Reduction</span>
// //                     </div>
// //                     <div className="h-[450px]">
// //                         <ClusterViz token={token} />
// //                     </div>
// //                 </div>

// //                 {/* --- SOURCE HEALTH --- */}
// //                 <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
// //                     <h3 className="font-bold text-lg mb-6">Source Balance</h3>
// //                     <div className="space-y-4">
// //                         {/* FIX: Safe check for sources object */}
// //                         {stats?.health?.sources ? Object.entries(stats.health.sources).map(([name, count]) => (
// //                             <div key={name} className="group flex flex-col gap-1 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
// //                                 <div className="flex justify-between items-center">
// //                                     <span className="text-sm font-bold text-slate-700">{name}</span>
// //                                     <span className="text-xs font-mono font-black text-blue-600">{count}</span>
// //                                 </div>
// //                                 <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
// //                                     <div 
// //                                         className="bg-blue-500 h-full rounded-full transition-all duration-1000" 
// //                                         style={{ width: `${Math.min((count / (stats.health.scraped_today || 1)) * 100, 100)}%` }}
// //                                     ></div>
// //                                 </div>
// //                             </div>
// //                         )) : <p className="text-slate-400 text-sm italic">No source data available today.</p>}
// //                     </div>
// //                 </div>
// //             </section>

// //             {/* --- CLUSTER INTERPRETATION TABLE --- */}
// //             <section className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
// //                 <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
// //                     <h3 className="font-bold text-slate-800">Cluster Logic & Metadata</h3>
// //                     <div className="flex gap-2">
// //                         <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
// //                             <FiCheckCircle /> GPT-SUMMARY READY
// //                         </span>
// //                     </div>
// //                 </div>
// //                 <div className="overflow-x-auto">
// //                     <table className="w-full text-left">
// //                         <thead className="text-[11px] uppercase bg-slate-50 text-slate-400 font-black tracking-wider">
// //                             <tr>
// //                                 <th className="px-6 py-4">Contextual Keywords</th>
// //                                 <th className="px-6 py-4">AI Generated Summary</th>
// //                                 <th className="px-6 py-4">IPTC Classification</th>
// //                                 <th className="px-6 py-4">Actions</th>
// //                             </tr>
// //                         </thead>
// //                         <tbody className="divide-y divide-slate-50 text-sm">
// //                             {clusters.map((cluster, i) => (
// //                                 <tr key={cluster._id || i} className="group hover:bg-blue-50/30 transition-colors">
// //                                     <td className="px-6 py-4">
// //                                         <div className="flex flex-wrap gap-1 max-w-[240px]">
// //                                             {cluster.keywords?.slice(0, 4).map(k => (
// //                                                 <span key={k} className="bg-white text-slate-600 px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-200 shadow-sm group-hover:border-blue-200 transition-colors">
// //                                                     #{k}
// //                                                 </span>
// //                                             ))}
// //                                         </div>
// //                                     </td>
// //                                     <td className="px-6 py-4 text-slate-600 leading-relaxed italic max-w-md">
// //                                         <p className="line-clamp-2">"{cluster.summary || 'No summary generated'}"</p>
// //                                     </td>
// //                                     <td className="px-6 py-4">
// //                                         <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase bg-purple-50 text-purple-600 border border-purple-100">
// //                                             {cluster.iptc_type || 'General'}
// //                                         </span>
// //                                     </td>
// //                                     <td className="px-6 py-4">
// //                                         <button className="text-slate-400 hover:text-blue-600 transition-colors">
// //                                             <FiAlertCircle size={18}/>
// //                                         </button>
// //                                     </td>
// //                                 </tr>
// //                             ))}
// //                         </tbody>
// //                     </table>
// //                 </div>
// //             </section>
// //         </div>
// //     );
// // };

// // // --- SUB-COMPONENTS ---
// // const StatCard = ({ icon, title, value, color }) => (
// //     <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5 group hover:border-blue-200 transition-all">
// //         <div className={`p-4 rounded-2xl bg-slate-50 ${color} group-hover:scale-110 transition-transform`}>
// //             {React.cloneElement(icon, { size: 24 })}
// //         </div>
// //         <div>
// //             <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">{title}</p>
// //             <h3 className={`text-2xl font-black ${color}`}>{value || 0}</h3>
// //         </div>
// //     </div>
// // );

// // export default AdminDashboard;

// import React, { useState, useEffect, useCallback } from 'react';
// import axios from 'axios';
// import { useAuth } from '../../context/AuthContext';
// import ClusterViz from './ClusterViz';
// import { 
//     FiRefreshCcw, FiDatabase, FiUsers, FiFileText, 
//     FiCheckCircle, FiAlertCircle, FiTrendingUp, FiLock
// } from 'react-icons/fi';

// const AdminDashboard = () => {
//     // 1. Destructure isAdmin from your useAuth hook
//     const { token, isAdmin } = useAuth();

//     const [stats, setStats] = useState({
//         total_articles: 0,
//         total_users: 0,
//         scraped_today: 0,
//         health: {
//             scraped_today: 0,
//             sources: {}
//         }
//     });
//     const [clusters, setClusters] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [isScraping, setIsScraping] = useState(false);

//     const fetchAdminData = useCallback(async () => {
//         // Double check token and admin status before fetching
//         if (!token || !isAdmin) return;
//         try {
//             setLoading(true);
//             const [statsRes, clusterRes] = await Promise.all([
//                 axios.get('http://localhost:8000/admin/comprehensive-stats', { headers: { Authorization: `Bearer ${token}` } }),
//                 axios.get('http://localhost:8000/admin/clusters-detailed', { headers: { Authorization: `Bearer ${token}` } })
//             ]);
            
//             const data = statsRes.data;
//             if (!data.health) {
//                 data.health = { scraped_today: data.scraped_today || 0, sources: {} };
//             }
            
//             setStats(data);
//             setClusters(clusterRes.data || []);
//         } catch (err) {
//             console.error("Dashboard Load Error:", err);
//         } finally {
//             setLoading(false);
//         }
//     }, [token, isAdmin]); // Add isAdmin to dependency array

//     useEffect(() => { fetchAdminData(); }, [fetchAdminData]);

//     const handleScrape = async () => {
//         if (!window.confirm("Trigger system-wide scrape? This will re-index current news.")) return;
//         setIsScraping(true);
//         try {
//             await axios.post('http://localhost:8000/admin/refresh-now', {}, { 
//                 headers: { Authorization: `Bearer ${token}` } 
//             });
//             alert("Scraper triggered successfully!");
//             fetchAdminData(); 
//         } catch (err) {
//             console.error("Scraper trigger failed:", err);
//         } finally {
//             setIsScraping(false);
//         }
//     };

//     // 2. Early return for non-admins (Access Denied View)
//     if (!isAdmin) {
//         return (
//             <div className="min-h-screen flex flex-col items-center justify-center space-y-4 bg-gray-50 text-center px-4">
//                 <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
//                     <FiLock size={32} />
//                 </div>
//                 <h1 className="text-3xl font-black tracking-tight text-slate-900">Access Restricted</h1>
//                 <p className="text-slate-500 font-medium max-w-md">
//                     You do not have permission to view the Control Center. Please log in with an administrator account to access these settings.
//                 </p>
//                 <a href="/" className="mt-8 px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors">
//                     Return to Homepage
//                 </a>
//             </div>
//         );
//     }

//     if (loading) return (
//         <div className="min-h-screen flex flex-col items-center justify-center space-y-4 bg-gray-50">
//             <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
//             <p className="text-gray-500 font-medium animate-pulse">Syncing Engine Metrics...</p>
//         </div>
//     );

//     return (
//         <div className="p-4 md:p-8 space-y-8 bg-gray-50 min-h-screen font-sans antialiased text-slate-900">
//             {/* --- HEADER --- */}
//             <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
//                 <div>
//                     <h1 className="text-3xl font-black tracking-tight text-slate-900">Control Center</h1>
//                     <p className="text-slate-500 text-sm font-medium">System Health & AI Analytics Overview</p>
//                 </div>
//                 <div className="flex gap-3">
//                     <button 
//                         onClick={fetchAdminData} 
//                         className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
//                     >
//                         <FiRefreshCcw className={loading ? "animate-spin" : ""} />
//                     </button>
//                     <button 
//                         onClick={handleScrape} 
//                         disabled={isScraping}
//                         className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold shadow-lg transition-all active:scale-95 ${
//                             isScraping ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 text-white'
//                         }`}
//                     >
//                         {isScraping ? 'Processing...' : <><FiRefreshCcw /> Run Manual Scrape</>}
//                     </button>
//                 </div>
//             </header>

//             {/* --- TOP METRICS GRID --- */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
//                 <StatCard icon={<FiFileText/>} title="Articles Today" value={stats?.health?.scraped_today ?? stats?.scraped_today} color="text-blue-600" />
//                 <StatCard icon={<FiDatabase/>} title="Total Indexed" value={stats?.total_articles} color="text-purple-600" />
//                 <StatCard icon={<FiUsers/>} title="Active Users" value={stats?.total_users || 0} color="text-emerald-600" />
//                 <StatCard icon={<FiTrendingUp/>} title="Clustered Events" value={clusters?.length || 0} color="text-orange-600" />
//             </div>

//             {/* --- VISUALIZATION SECTION --- */}
//             <section className="grid grid-cols-1 xl:grid-cols-3 gap-8">
//                 <div className="xl:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
//                     <div className="flex items-center justify-between mb-6">
//                         <h3 className="font-bold text-lg">Semantic Embedding Map</h3>
//                         <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">t-SNE Dimensionality Reduction</span>
//                     </div>
//                     <div className="h-[450px]">
//                         <ClusterViz token={token} />
//                     </div>
//                 </div>

//                 {/* --- SOURCE HEALTH --- */}
//                 <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
//                     <h3 className="font-bold text-lg mb-6">Source Balance</h3>
//                     <div className="space-y-4">
//                         {stats?.health?.sources ? Object.entries(stats.health.sources).map(([name, count]) => (
//                             <div key={name} className="group flex flex-col gap-1 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
//                                 <div className="flex justify-between items-center">
//                                     <span className="text-sm font-bold text-slate-700">{name}</span>
//                                     <span className="text-xs font-mono font-black text-blue-600">{count}</span>
//                                 </div>
//                                 <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
//                                     <div 
//                                         className="bg-blue-500 h-full rounded-full transition-all duration-1000" 
//                                         style={{ width: `${Math.min((count / (stats.health.scraped_today || 1)) * 100, 100)}%` }}
//                                     ></div>
//                                 </div>
//                             </div>
//                         )) : <p className="text-slate-400 text-sm italic">No source data available today.</p>}
//                     </div>
//                 </div>
//             </section>

//             {/* --- CLUSTER INTERPRETATION TABLE --- */}
//             <section className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
//                 <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
//                     <h3 className="font-bold text-slate-800">Cluster Logic & Metadata</h3>
//                     <div className="flex gap-2">
//                         <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
//                             <FiCheckCircle /> GPT-SUMMARY READY
//                         </span>
//                     </div>
//                 </div>
//                 <div className="overflow-x-auto">
//                     <table className="w-full text-left">
//                         <thead className="text-[11px] uppercase bg-slate-50 text-slate-400 font-black tracking-wider">
//                             <tr>
//                                 <th className="px-6 py-4">Contextual Keywords</th>
//                                 <th className="px-6 py-4">AI Generated Summary</th>
//                                 <th className="px-6 py-4">IPTC Classification</th>
//                                 <th className="px-6 py-4">Actions</th>
//                             </tr>
//                         </thead>
//                         <tbody className="divide-y divide-slate-50 text-sm">
//                             {clusters.map((cluster, i) => (
//                                 <tr key={cluster._id || i} className="group hover:bg-blue-50/30 transition-colors">
//                                     <td className="px-6 py-4">
//                                         <div className="flex flex-wrap gap-1 max-w-[240px]">
//                                             {cluster.keywords?.slice(0, 4).map(k => (
//                                                 <span key={k} className="bg-white text-slate-600 px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-200 shadow-sm group-hover:border-blue-200 transition-colors">
//                                                     #{k}
//                                                 </span>
//                                             ))}
//                                         </div>
//                                     </td>
//                                     <td className="px-6 py-4 text-slate-600 leading-relaxed italic max-w-md">
//                                         <p className="line-clamp-2">"{cluster.summary || 'No summary generated'}"</p>
//                                     </td>
//                                     <td className="px-6 py-4">
//                                         <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase bg-purple-50 text-purple-600 border border-purple-100">
//                                             {cluster.iptc_type || 'General'}
//                                         </span>
//                                     </td>
//                                     <td className="px-6 py-4">
//                                         <button className="text-slate-400 hover:text-blue-600 transition-colors">
//                                             <FiAlertCircle size={18}/>
//                                         </button>
//                                     </td>
//                                 </tr>
//                             ))}
//                         </tbody>
//                     </table>
//                 </div>
//             </section>
//         </div>
//     );
// };

// // --- SUB-COMPONENTS ---
// const StatCard = ({ icon, title, value, color }) => (
//     <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5 group hover:border-blue-200 transition-all">
//         <div className={`p-4 rounded-2xl bg-slate-50 ${color} group-hover:scale-110 transition-transform`}>
//             {React.cloneElement(icon, { size: 24 })}
//         </div>
//         <div>
//             <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">{title}</p>
//             <h3 className={`text-2xl font-black ${color}`}>{value || 0}</h3>
//         </div>
//     </div>
// );

// export default AdminDashboard;

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import ClusterViz from './ClusterViz';
import { 
    FiRefreshCcw, FiDatabase, FiUsers, FiFileText, 
    FiCheckCircle, FiAlertCircle, FiTrendingUp, FiLock
} from 'react-icons/fi';

const AdminDashboard = () => {
    // 1. Destructure user instead of isAdmin
    const { token, user } = useAuth();

    const [stats, setStats] = useState({
        total_articles: 0,
        total_users: 0,
        scraped_today: 0,
        health: {
            scraped_today: 0,
            sources: {}
        }
    });
    const [clusters, setClusters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isScraping, setIsScraping] = useState(false);

    const fetchAdminData = useCallback(async () => {
        // Double check token and hardcoded email before fetching
        if (!token || user?.email !== 'sapen@gmail.com') return;
        try {
            setLoading(true);
            const [statsRes, clusterRes] = await Promise.all([
                axios.get('http://localhost:8000/admin/comprehensive-stats', { headers: { Authorization: `Bearer ${token}` } }),
                axios.get('http://localhost:8000/admin/clusters-detailed', { headers: { Authorization: `Bearer ${token}` } })
            ]);
            
            const data = statsRes.data;
            if (!data.health) {
                data.health = { scraped_today: data.scraped_today || 0, sources: {} };
            }
            
            setStats(data);
            setClusters(clusterRes.data || []);
        } catch (err) {
            console.error("Dashboard Load Error:", err);
        } finally {
            setLoading(false);
        }
    }, [token, user]); // Depend on user instead of isAdmin

    useEffect(() => { fetchAdminData(); }, [fetchAdminData]);

    const handleScrape = async () => {
        if (!window.confirm("Trigger system-wide scrape? This will re-index current news.")) return;
        setIsScraping(true);
        try {
            await axios.post('http://localhost:8000/admin/refresh-now', {}, { 
                headers: { Authorization: `Bearer ${token}` } 
            });
            alert("Scraper triggered successfully!");
            fetchAdminData(); 
        } catch (err) {
            console.error("Scraper trigger failed:", err);
        } finally {
            setIsScraping(false);
        }
    };

    // 2. Early return for non-admins using HARDCODED email
    if (user?.email !== 'sapen@gmail.com') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center space-y-4 bg-gray-50 text-center px-4">
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                    <FiLock size={32} />
                </div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">Access Restricted</h1>
                <p className="text-slate-500 font-medium max-w-md">
                    Only sapen@gmail.com can view the Control Center.
                </p>
                <a href="/" className="mt-8 px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors">
                    Return to Homepage
                </a>
            </div>
        );
    }

    if (loading) return (
        <div className="min-h-screen flex flex-col items-center justify-center space-y-4 bg-gray-50">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-500 font-medium animate-pulse">Syncing Engine Metrics...</p>
        </div>
    );

    return (
        <div className="p-4 md:p-8 space-y-8 bg-gray-50 min-h-screen font-sans antialiased text-slate-900">
            {/* --- HEADER --- */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">Control Center</h1>
                    <p className="text-slate-500 text-sm font-medium">System Health & AI Analytics Overview</p>
                </div>
                <div className="flex gap-3">
                    <button 
                        onClick={fetchAdminData} 
                        className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                        <FiRefreshCcw className={loading ? "animate-spin" : ""} />
                    </button>
                    <button 
                        onClick={handleScrape} 
                        disabled={isScraping}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold shadow-lg transition-all active:scale-95 ${
                            isScraping ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 text-white'
                        }`}
                    >
                        {isScraping ? 'Processing...' : <><FiRefreshCcw /> Run Manual Scrape</>}
                    </button>
                </div>
            </header>

            {/* --- TOP METRICS GRID --- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard icon={<FiFileText/>} title="Articles Today" value={stats?.health?.scraped_today ?? stats?.scraped_today} color="text-blue-600" />
                <StatCard icon={<FiDatabase/>} title="Total Indexed" value={stats?.total_articles} color="text-purple-600" />
                <StatCard icon={<FiUsers/>} title="Active Users" value={stats?.total_users || 0} color="text-emerald-600" />
                <StatCard icon={<FiTrendingUp/>} title="Clustered Events" value={clusters?.length || 0} color="text-orange-600" />
            </div>

            {/* --- VISUALIZATION SECTION --- */}
            <section className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                <div className="xl:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-lg">Semantic Embedding Map</h3>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">t-SNE Dimensionality Reduction</span>
                    </div>
                    <div className="h-[450px]">
                        <ClusterViz token={token} />
                    </div>
                </div>

                {/* --- SOURCE HEALTH --- */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                    <h3 className="font-bold text-lg mb-6">Source Balance</h3>
                    <div className="space-y-4">
                        {stats?.health?.sources ? Object.entries(stats.health.sources).map(([name, count]) => (
                            <div key={name} className="group flex flex-col gap-1 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-bold text-slate-700">{name}</span>
                                    <span className="text-xs font-mono font-black text-blue-600">{count}</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                    <div 
                                        className="bg-blue-500 h-full rounded-full transition-all duration-1000" 
                                        style={{ width: `${Math.min((count / (stats.health.scraped_today || 1)) * 100, 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                        )) : <p className="text-slate-400 text-sm italic">No source data available today.</p>}
                    </div>
                </div>
            </section>

            {/* --- CLUSTER INTERPRETATION TABLE --- */}
            <section className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                    <h3 className="font-bold text-slate-800">Cluster Logic & Metadata</h3>
                    <div className="flex gap-2">
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                            <FiCheckCircle /> GPT-SUMMARY READY
                        </span>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="text-[11px] uppercase bg-slate-50 text-slate-400 font-black tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Contextual Keywords</th>
                                <th className="px-6 py-4">AI Generated Summary</th>
                                <th className="px-6 py-4">IPTC Classification</th>
                                <th className="px-6 py-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 text-sm">
                            {clusters.map((cluster, i) => (
                                <tr key={cluster._id || i} className="group hover:bg-blue-50/30 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex flex-wrap gap-1 max-w-[240px]">
                                            {cluster.keywords?.slice(0, 4).map(k => (
                                                <span key={k} className="bg-white text-slate-600 px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-200 shadow-sm group-hover:border-blue-200 transition-colors">
                                                    #{k}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-slate-600 leading-relaxed italic max-w-md">
                                        <p className="line-clamp-2">"{cluster.summary || 'No summary generated'}"</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase bg-purple-50 text-purple-600 border border-purple-100">
                                            {cluster.iptc_type || 'General'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <button className="text-slate-400 hover:text-blue-600 transition-colors">
                                            <FiAlertCircle size={18}/>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

// --- SUB-COMPONENTS ---
const StatCard = ({ icon, title, value, color }) => (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5 group hover:border-blue-200 transition-all">
        <div className={`p-4 rounded-2xl bg-slate-50 ${color} group-hover:scale-110 transition-transform`}>
            {React.cloneElement(icon, { size: 24 })}
        </div>
        <div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">{title}</p>
            <h3 className={`text-2xl font-black ${color}`}>{value || 0}</h3>
        </div>
    </div>
);

export default AdminDashboard;