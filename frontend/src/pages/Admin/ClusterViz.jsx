import React, { useEffect, useState } from 'react';
import { Scatter } from 'react-chartjs-2';
import axios from 'axios';
import { 
    Chart as ChartJS, 
    LinearScale, 
    PointElement, 
    Tooltip, 
    Legend 
} from 'chart.js';

ChartJS.register(LinearScale, PointElement, Tooltip, Legend);

// 1. FIXED: Added English fallbacks in case the backend returns English categories
const CATEGORY_COLORS = {
    "राजनीति": "#ef4444", "Politics": "#ef4444", "politics": "#ef4444",
    "खेलकुद": "#0cd656",  "Sports": "#0cd656", "sports": "#0cd656",
    "अर्थतन्त्र": "#f59e0b", "Economy": "#f59e0b", "economy": "#f59e0b", "Business": "#f59e0b",
    "प्रविधि": "#3b82f6",   "Technology": "#3b82f6", "technology": "#3b82f6", "Tech": "#3b82f6",
    "मनोरञ्जन": "#a855f7", "Entertainment": "#a855f7", "entertainment": "#a855f7",
    "स्वास्थ्य": "#ec4899",  "Health": "#ec4899", "health": "#ec4899",
    "विश्व": "#64748b",     "World": "#64748b", "world": "#64748b",
    "विविध": "#cbd5e1",     "Others": "#cbd5e1", "others": "#cbd5e1", "General": "#cbd5e1"
};

const ClusterViz = ({ token }) => {
    const [chartData, setChartData] = useState({ datasets: [] });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchVizData = async () => {
            try {
                const res = await axios.get('http://localhost:8000/admin/cluster-viz', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                // SAFETY CHECK: Handle cases where data might be wrapped or empty
                const data = Array.isArray(res.data) ? res.data : (res.data.points || []);

                const groups = data.reduce((acc, point) => {
                    const cat = point.category || "विविध";
                    if (!acc[cat]) acc[cat] = [];
                    acc[cat].push({
                        x: point.x,
                        y: point.y,
                        title: point.label // Backend sends 'label', ChartJS uses 'title'
                    });
                    return acc;
                }, {});

                // Create datasets for Chart.js
                const datasets = Object.keys(groups).map(cat => {
                    const color = CATEGORY_COLORS[cat] || "#cbd5e1";

                    return {
                        label: cat,
                        data: groups[cat],
                        backgroundColor: color,      // Colors the legend
                        // 2. FIXED: Explicitly added point background and border colors
                        pointBackgroundColor: color, // Colors the inside of the dot
                        pointBorderColor: color,     // Colors the outline of the dot
                        pointRadius: 6,
                        pointHoverRadius: 8,
                    };
                });

                setChartData({ datasets });
            } catch (err) {
                console.error("Viz Load Error:", err);
            } finally {
                setLoading(false);
            }
        };

        if (token) fetchVizData();
    }, [token]);

    if (loading) return <div className="h-full flex items-center justify-center text-slate-400">Projecting Embeddings...</div>;

    return (
        <Scatter 
            data={chartData} 
            options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { display: false }, // t-SNE coordinates are arbitrary
                    y: { display: false }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: { size: 10, weight: 'bold' }
                        }
                    },
                    tooltip: {
                        backgroundColor: '#1e293b',
                        padding: 12,
                        titleFont: { size: 14 },
                        bodyFont: { size: 12 },
                        callbacks: {
                            label: (ctx) => ` ${ctx.raw.title}`
                        }
                    }
                }
            }} 
        />
    );
};

export default ClusterViz;