import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Play, Pause, RefreshCw, Trash2, Globe, Plus, X } from 'lucide-react';

const ScraperManager = () => {
    const [sources, setSources] = useState([]);
    const [isScraping, setIsScraping] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    
    // New Source Form State
    const [newSource, setNewSource] = useState({ name: '', url: '' });

    const fetchSources = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get('http://localhost:8000/admin/sources', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSources(res.data);
        } catch (error) {
            console.error("Failed to fetch sources:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { 
        fetchSources(); 
    }, [fetchSources]);

    // --- Actions ---

    const handleAddSource = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('http://localhost:8000/admin/sources', 
                { ...newSource, is_active: true, last_scraped: "Never" },
                { headers: { Authorization: `Bearer ${token}` }}
            );
            setSources([...sources, res.data]);
            setIsModalOpen(false);
            setNewSource({ name: '', url: '' });
        } catch (err) {
            console.error("Add source failed:", err);
            alert("Failed to add source. Check console.");
        }
    };

    const toggleSource = async (id, currentStatus) => {
        try {
            const token = localStorage.getItem('token');
            await axios.patch(`http://localhost:8000/admin/sources/${id}`, 
                { is_active: !currentStatus },
                { headers: { Authorization: `Bearer ${token}` }}
            );
            setSources(prev => prev.map(s => s._id === id ? { ...s, is_active: !currentStatus } : s));
        } catch (err) { 
            console.error("Toggle failed:", err); 
        }
    };

    const deleteSource = async (id) => {
        if (!window.confirm("Delete this source?")) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`http://localhost:8000/admin/sources/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSources(prev => prev.filter(s => s._id !== id));
        } catch (err) { 
            console.error("Delete failed:", err); 
        }
    };

    const triggerManualScrape = async () => {
        setIsScraping(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post('http://localhost:8000/scrape-now', {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert("Scraper started!");
        } catch (err) {
            console.error("Scrape trigger failed:", err);
        } finally { 
            setIsScraping(false); 
        }
    };

    // --- Loading State Render ---
    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-20 text-gray-500 bg-white rounded-2xl border border-gray-100">
                <RefreshCw className="w-8 h-8 animate-spin mb-4 text-indigo-500" />
                <p className="font-medium">Loading sources...</p>
            </div>
        );
    }

    return (
        <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 relative">
            {/* Header Area */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Scraper Control</h2>
                    <p className="text-gray-500 text-sm">{sources.length} sources configured</p>
                </div>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2.5 rounded-xl hover:bg-gray-200 transition-all font-medium"
                    >
                        <Plus className="w-4 h-4" /> Add Source
                    </button>
                    <button 
                        onClick={triggerManualScrape}
                        disabled={isScraping}
                        className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-lg shadow-indigo-100 font-medium"
                    >
                        <RefreshCw className={`w-4 h-4 ${isScraping ? 'animate-spin' : ''}`} />
                        {isScraping ? "Scraping..." : "Scrape All"}
                    </button>
                </div>
            </div>

            {/* Source List */}
            <div className="grid gap-4">
                {sources.length === 0 ? (
                    <div className="text-center py-10 border-2 border-dashed border-gray-100 rounded-xl text-gray-400">
                        No sources found. Click "Add Source" to begin.
                    </div>
                ) : (
                    sources.map(source => (
                        <div key={source._id} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${source.is_active ? 'bg-gray-50/50 border-gray-100' : 'bg-gray-100/30 border-dashed border-gray-200 opacity-60'}`}>
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-lg ${source.is_active ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-200 text-gray-500'}`}>
                                    <Globe className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-800">{source.name}</h3>
                                    <p className="text-xs text-gray-400 font-mono truncate max-w-50">{source.url}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-6">
                                <div className="text-right hidden sm:block">
                                    <p className="text-[10px] uppercase font-bold text-gray-400">Sync Status</p>
                                    <p className="text-sm text-gray-600">{source.last_scraped || "Never"}</p>
                                </div>
                                <div className="flex gap-1 border-l pl-4">
                                    <button onClick={() => toggleSource(source._id, source.is_active)} className="p-2 hover:bg-white rounded-lg transition-colors">
                                        {source.is_active ? <Pause className="w-5 h-5 text-amber-500" /> : <Play className="w-5 h-5 text-green-500" />}
                                    </button>
                                    <button onClick={() => deleteSource(source._id)} className="p-2 hover:bg-red-50 text-gray-300 hover:text-red-500 rounded-lg transition-colors">
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Add Source Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-800">Add News Source</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <form onSubmit={handleAddSource} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Source Name</label>
                                <input 
                                    required
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                    placeholder="e.g. Online Khabar"
                                    value={newSource.name}
                                    onChange={e => setNewSource({...newSource, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">RSS Feed URL</label>
                                <input 
                                    required
                                    type="url"
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm"
                                    placeholder="https://example.com/feed"
                                    value={newSource.url}
                                    onChange={e => setNewSource({...newSource, url: e.target.value})}
                                />
                            </div>
                            <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all mt-4">
                                Save Source
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ScraperManager;