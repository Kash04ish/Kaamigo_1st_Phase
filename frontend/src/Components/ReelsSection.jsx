import React from 'react';
import { Link } from 'react-router-dom';
import { FaVideo, FaPlay } from 'react-icons/fa';

// This is a simplified version of the ReelsSection for use in the explore page
const ReelsSection = () => {
  // Sample preview data - in a real app this would come from an API
  const previewReels = [
    { id: 1, title: 'UI/UX Design Process', category: 'Design', thumbnail: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80' },
    { id: 2, title: 'Full Stack Development', category: 'Programming', thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-1.2.1&auto=format&fit=crop&w=1352&q=80' },
    { id: 3, title: 'Logo Design Tutorial', category: 'Design', thumbnail: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&q=80' },
    { id: 4, title: 'SEO Best Practices', category: 'Marketing', thumbnail: 'https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?ixlib=rb-1.2.1&auto=format&fit=crop&w=1353&q=80' },
  ];

  return (
    <div className="bg-white p-6 rounded-xl shadow-md mt-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800 flex items-center">
          <FaVideo className="mr-2 text-purple-600" />
          Trending Reels
        </h2>
        <Link 
          to="/explore/reels" 
          className="text-sm text-purple-600 hover:text-purple-800 hover:underline"
        >
          View All
        </Link>
      </div>
      
      <p className="text-gray-600 mb-4">
        Discover trending videos from freelancers showcasing their skills and portfolios.
      </p>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {previewReels.map(reel => (
          <Link 
            key={reel.id}
            to="/explore/reels" 
            className="relative aspect-[9/16] rounded-lg overflow-hidden group"
          >
            <div 
              className="absolute inset-0 bg-cover bg-center" 
              style={{ backgroundImage: `url(${reel.thumbnail})` }}
            />
            <div className="absolute inset-0 bg-black bg-opacity-40 flex flex-col justify-end p-2">
              <div className="text-white text-xs font-medium">{reel.title}</div>
              <div className="text-gray-200 text-xs">{reel.category}</div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="bg-purple-600 rounded-full p-3">
                <FaPlay className="text-white" />
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      <Link 
        to="/explore/reels" 
        className="block w-full text-center bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white font-medium py-2 px-4 rounded-md mt-4 transition-all duration-300"
      >
        Explore All Reels
      </Link>
    </div>
  );
};

export default ReelsSection;
