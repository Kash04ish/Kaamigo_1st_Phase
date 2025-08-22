import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { LuLayoutDashboard } from "react-icons/lu";
import { FaVideo, FaBriefcase, FaUserAlt, FaCrown, FaQuestion, FaRocket, FaPlay } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import ReelUpload from "../Components/ReelUpload";
import ReelModal from "../Components/ReelModal";
import styles from "./Reels.module.css";
import { auth, db } from "../utils/firebase";
import { collection, query, orderBy, getDocs } from "firebase/firestore";

// Main component for the Reels page
const ReelsPage = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [userProfiles, setUserProfiles] = useState({});

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [currentReelIndex, setCurrentReelIndex] = useState(0);
  const [reels, setReels] = useState([]);

  const categories = [
    "All",
    "Design",
    "Development",
    "Multimedia",
    "Writing",
    "Marketing",
    "Admin Support",
    "Consulting",
    "Finance",
    "Data Science",
  ];

  const fetchReels = async () => {
    try {
      const q = query(collection(db, "reels"), orderBy("created_at", "desc"));
      const querySnapshot = await getDocs(q);
      const reelsData = [];
      querySnapshot.forEach((doc) => {
        reelsData.push({ id: doc.id, ...doc.data() });
      });
      setReels(reelsData);

      // Fetch user profiles for all reels
      const uniqueUserIds = [...new Set(reelsData.map((reel) => reel.user_id))];
      for (const userId of uniqueUserIds) {
        if (userId) {
          await fetchUserProfile(userId);
        }
      }
    } catch (error) {
      console.error("Error fetching reels:", error);
      setReels([]);
    }
  };

  // Function to fetch a single user profile
  const fetchUserProfile = async (userId) => {
    if (!userId) return null;

    // If we already have this user's profile
    if (userProfiles[userId]) return userProfiles[userId];

    try {
      // For the current user, use data from auth
      if (auth.currentUser && auth.currentUser.uid === userId) {
        const profile = {
          displayName: auth.currentUser.displayName || "User",
          photoURL: auth.currentUser.photoURL || null,
          username: auth.currentUser.email?.split("@")[0] || userId.substring(0, 8),
        };
        
        setUserProfiles(prev => ({ ...prev, [userId]: profile }));
        return profile;
      }

      // For other users, you might want to fetch from backend
      // This is just a placeholder - in a real app you'd fetch from your backend
      const profile = {
        displayName: "User",
        photoURL: null,
        username: userId.substring(0, 8),
      };
      
      setUserProfiles(prev => ({ ...prev, [userId]: profile }));
      return profile;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      const fallbackProfile = {
        displayName: "User",
        photoURL: null,
        username: userId.substring(0, 8),
      };
      
      setUserProfiles(prev => ({ ...prev, [userId]: fallbackProfile }));
      return fallbackProfile;
    }
  };

  useEffect(() => {
    fetchReels();
  }, []);

  const openReelModal = (index) => {
    setCurrentReelIndex(index);
    setShowModal(true);
    document.body.style.overflow = "hidden"; // Prevent background scrolling
  };

  const closeReelModal = () => {
    setShowModal(false);
    document.body.style.overflow = "auto"; // Restore scrolling
  };

  const handleShareReel = async (reelId) => {
    // Example share implementation
    try {
      await fetch(`/api/reels/${reelId}/share`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      // Update the UI as needed
      fetchReels();
    } catch (error) {
      console.error('Error sharing reel:', error);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-purple-50 to-orange-100 font-[Inter]">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r shadow-xl p-6 space-y-6 rounded-r-xl">
        <h2 className="text-2xl font-extrabold text-purple-700 mb-6">📍 Kaamigo</h2>
        <nav className="space-y-3">
          {[
            { label: "Explore", path: "/explore", icon: <LuLayoutDashboard /> },
            { label: "Reels", path: "/explore/reels", icon: <FaVideo /> },
            { label: "Jobs", path: "/explore/jobs", icon: <FaBriefcase /> },
            { label: "Profile", path: "/explore/profile", icon: <FaUserAlt /> },
            { label: "Features", path: "/explore/features", icon: <FaRocket /> },
            { label: "How it Works", path: "/explore/how-it-works", icon: <FaQuestion /> },
            { label: "Premium", path: "/explore/featurebtn", icon: <FaCrown /> },
          ].map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-5 py-3 rounded-lg text-sm font-semibold transition-all duration-300 shadow-sm ${
                  isActive
                    ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md"
                    : "text-gray-700 hover:bg-purple-100 hover:text-purple-800"
                }`
              }
            >
              <span className="text-xl">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 space-y-10">
        {/* Discover Categories */}
        <section className="space-y-4 bg-white p-7 rounded-xl shadow-lg border border-purple-100">
          <h2 className="text-3xl font-bold text-purple-600">🎯 Discover Categories</h2>
          <div className="flex flex-wrap gap-3">
            {categories.map((category, index) => (
              <button
                key={index}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full border transition text-sm font-medium shadow-sm ${
                  selectedCategory === category
                    ? "bg-purple-600 text-white shadow-md"
                    : "bg-white text-gray-700 hover:bg-gradient-to-r from-purple-500 to-violet-500 hover:text-white"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        {/* Upload Reel Component */}
        <ReelUpload onUploadSuccess={fetchReels} />

        {/* Featured Reels */}
        <section className="space-y-4 bg-white p-7 rounded-xl shadow-lg border border-purple-100">
          <h2 className="text-3xl font-bold text-purple-600">🎥 Featured Reels</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {reels
              .filter((r) => selectedCategory === "All" || r.category === selectedCategory)
              .map((reel, index) => (
                <div
                  key={reel.id}
                  onClick={() => openReelModal(index)}
                  className="relative rounded-xl overflow-hidden aspect-[9/16] shadow-md cursor-pointer hover:scale-105 transition duration-300"
                >
                  {/* Thumbnail */}
                  {reel.thumbnail_url ? (
                    <img
                      src={reel.thumbnail_url}
                      alt={reel.title || "Reel"}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "https://via.placeholder.com/400x700?text=Thumbnail+Error";
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                      <span className="text-gray-500 text-sm">No Thumbnail</span>
                    </div>
                  )}

                  {/* Play icon overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 hover:opacity-100 transition-opacity">
                    <div className="w-12 h-12 rounded-full bg-white bg-opacity-80 flex items-center justify-center">
                      <FaPlay className="text-purple-600 ml-1" />
                    </div>
                  </div>

                  {/* Bottom gradient overlay */}
                  <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-black to-transparent opacity-80"></div>

                  {/* Video info overlay at bottom */}
                  <div className="absolute bottom-0 left-0 right-0 p-3 text-white z-10">
                    <h3 className="font-medium text-sm truncate">
                      {reel.title || "Untitled Reel"}
                    </h3>

                    {/* User info */}
                    <div className="flex items-center gap-2 mt-1">
                      {userProfiles[reel.user_id]?.photoURL ? (
                        <img
                          src={userProfiles[reel.user_id]?.photoURL}
                          alt={userProfiles[reel.user_id]?.displayName || "User"}
                          className="w-5 h-5 rounded-full object-cover"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              userProfiles[reel.user_id]?.displayName || "User"
                            )}&background=random`;
                          }}
                        />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-purple-600 flex items-center justify-center text-white text-xs">
                          {((userProfiles[reel.user_id]?.displayName || "U")[0] || "U").toUpperCase()}
                        </div>
                      )}
                      <span className="text-xs truncate">
                        {userProfiles[reel.user_id]?.username ||
                          userProfiles[reel.user_id]?.displayName ||
                          (reel.user_id ? `User ${reel.user_id.substring(0, 4)}` : "Unknown User")}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </section>

        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-4 right-4 bg-orange-600 text-white px-4 py-2 rounded-full shadow-md hover:bg-gradient-to-r from-orange-400 to-yellow-500 transition duration-300"
        >
          Go Back
        </button>

        {/* Reel Modal */}
        <AnimatePresence>
          <ReelModal
            showModal={showModal}
            currentReelIndex={currentReelIndex}
            setCurrentReelIndex={setCurrentReelIndex}
            reels={reels}
            selectedCategory={selectedCategory}
            userProfiles={userProfiles}
            onClose={closeReelModal}
            onShare={handleShareReel}
          />
        </AnimatePresence>
      </main>
    </div>
  );
};

export default ReelsPage;
