import NewsGrid from '../components/NewsGrid';

const Home = () => {
  return (
    <main className="bg-gray-50 min-h-screen">
      {/* Hero Section / Banner */}
      <div className="bg-blue-600 py-12 text-white text-center mb-8">
        <h1 className="text-4xl font-black mb-2">LUMINA NEWS</h1>
        <p className="text-blue-100">AI-Powered Nepali News Portal</p>
      </div>

      {/* The News Feed we built earlier */}
      <div className="container mx-auto">
        <NewsGrid />
      </div>
    </main>
  );
};

export default Home;