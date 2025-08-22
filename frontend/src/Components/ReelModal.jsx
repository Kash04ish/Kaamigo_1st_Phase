import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FaHeart, FaRegHeart, FaComment, FaShare, FaTimes, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { useAuth } from '@clerk/clerk-react';
import { doc, updateDoc, arrayUnion, increment, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../utils/firebase';

const ReelModal = ({ 
  showModal, 
  currentReelIndex, 
  setCurrentReelIndex,
  reels, 
  selectedCategory, 
  userProfiles,
  onClose, 
  onShare 
}) => {
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [isLiked, setIsLiked] = useState(false);
  const videoRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const { userId, isSignedIn } = useAuth();

  const filteredReels = reels.filter(
    (r) => selectedCategory === "All" || r.category === selectedCategory
  );
  
  const currentReel = filteredReels[currentReelIndex];

  useEffect(() => {
    if (showModal && currentReel) {
      // Reset video and load comments when changing reels
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
        videoRef.current.load();
      }
      
      setIsLoading(true);
      setComment('');
      
      // Check if user liked this reel
      const checkLikedStatus = async () => {
        if (!isSignedIn || !userId) {
          setIsLiked(false);
          return;
        }
        
        try {
          const likeRef = doc(db, `reels/${currentReel.id}/likes/${userId}`);
          const likeDoc = await getDoc(likeRef);
          setIsLiked(likeDoc.exists());
        } catch (error) {
          console.error("Error checking like status:", error);
          setIsLiked(false);
        }
      };
      
      // Load comments
      const loadComments = async () => {
        try {
          const reelRef = doc(db, "reels", currentReel.id);
          const reelDoc = await getDoc(reelRef);
          
          if (reelDoc.exists() && reelDoc.data().comments) {
            setComments(reelDoc.data().comments || []);
          } else {
            setComments([]);
          }
        } catch (error) {
          console.error("Error loading comments:", error);
          setComments([]);
        }
      };
      
      checkLikedStatus();
      loadComments();
    }
  }, [showModal, currentReel, currentReelIndex, isSignedIn, userId]);

  const handleVideoLoad = () => {
    setIsLoading(false);
    if (videoRef.current) {
      videoRef.current.play().catch((e) => console.error("Auto-play prevented:", e));
    }
  };

  const handleLike = async () => {
    if (!isSignedIn || !userId || !currentReel) return;
    
    try {
      const newLikedStatus = !isLiked;
      setIsLiked(newLikedStatus);
      
      // Update like count in the reel document
      const reelRef = doc(db, "reels", currentReel.id);
      await updateDoc(reelRef, {
        likes: increment(newLikedStatus ? 1 : -1)
      });
      
      // Record the like in a subcollection for efficient querying
      const likeRef = doc(db, `reels/${currentReel.id}/likes/${userId}`);
      
      if (newLikedStatus) {
        await setDoc(likeRef, {
          userId,
          timestamp: new Date()
        });
      } else {
        // Remove the like document
        try {
          await deleteDoc(likeRef);
        } catch (error) {
          console.error("Error removing like:", error);
        }
      }
    } catch (error) {
      console.error("Error updating like:", error);
      setIsLiked(!isLiked); // Revert UI state on error
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim() || !isSignedIn || !userId || !currentReel) return;

    const newComment = {
      text: comment.trim(),
      userId,
      username: userProfiles[userId]?.username || "User",
      timestamp: new Date().toISOString()
    };

    try {
      // Add comment to Firestore
      const reelRef = doc(db, "reels", currentReel.id);
      await updateDoc(reelRef, {
        comments: arrayUnion(newComment)
      });
      
      // Update local state
      setComments([...comments, newComment]);
      setComment('');
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const handlePrevious = () => {
    if (currentReelIndex > 0) {
      setCurrentReelIndex(currentReelIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentReelIndex < filteredReels.length - 1) {
      setCurrentReelIndex(currentReelIndex + 1);
    }
  };

  const handleShare = () => {
    if (currentReel && onShare) {
      onShare(currentReel.id);
    }
  };

  if (!showModal || !currentReel) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90"
      onClick={onClose}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white z-50 p-2"
      >
        <FaTimes className="text-2xl" />
      </button>
      
      {/* Navigation buttons */}
      {currentReelIndex > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handlePrevious();
          }}
          className="absolute left-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full z-50"
        >
          <FaChevronLeft className="text-xl" />
        </button>
      )}
      
      {currentReelIndex < filteredReels.length - 1 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          className="absolute right-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full z-50"
        >
          <FaChevronRight className="text-xl" />
        </button>
      )}
      
      {/* Modal content container */}
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-6xl h-[80vh] bg-black rounded-xl overflow-hidden"
      >
        {/* Video Section */}
        <div className="w-full md:w-2/3 h-full relative bg-black flex items-center justify-center">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
          
          <video
            ref={videoRef}
            src={currentReel.video_url}
            className="h-full w-full object-contain"
            controls
            onLoadedData={handleVideoLoad}
            poster={currentReel.thumbnail_url || ""}
          />
        </div>
        
        {/* Comments & Info Section */}
        <div className="hidden md:flex flex-col w-1/3 bg-white h-full">
          {/* Creator info */}
          <div className="p-4 border-b flex items-center gap-3">
            {userProfiles[currentReel.user_id]?.photoURL ? (
              <img
                src={userProfiles[currentReel.user_id]?.photoURL}
                alt={userProfiles[currentReel.user_id]?.displayName || "User"}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white">
                {((userProfiles[currentReel.user_id]?.displayName || "U")[0] || "U").toUpperCase()}
              </div>
            )}
            <div>
              <h3 className="font-semibold">
                {userProfiles[currentReel.user_id]?.username ||
                 userProfiles[currentReel.user_id]?.displayName ||
                 "User"}
              </h3>
              <p className="text-xs text-gray-500">{currentReel.category}</p>
            </div>
          </div>
          
          {/* Reel details */}
          <div className="p-4 border-b">
            <h2 className="font-bold text-lg mb-2">{currentReel.title || "Untitled Reel"}</h2>
            {currentReel.description && (
              <p className="text-gray-700 text-sm">{currentReel.description}</p>
            )}
          </div>
          
          {/* Comments section */}
          <div className="flex-1 overflow-y-auto p-4">
            <h3 className="font-semibold mb-3">Comments</h3>
            
            {comments.length === 0 ? (
              <p className="text-gray-500 text-sm">No comments yet. Be the first to comment!</p>
            ) : (
              <div className="space-y-3">
                {comments.map((comment, index) => (
                  <div key={index} className="flex gap-2">
                    <div className="w-8 h-8 rounded-full bg-gray-200 flex-shrink-0 flex items-center justify-center">
                      {comment.username ? comment.username[0].toUpperCase() : "U"}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="font-medium text-sm">{comment.username || "User"}</p>
                        <span className="text-xs text-gray-500">
                          {new Date(comment.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm">{comment.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Interaction section */}
          <div className="p-4 border-t">
            <div className="flex gap-5 mb-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleLike();
                }}
                className="flex items-center gap-1 text-sm"
              >
                {isLiked ? (
                  <FaHeart className="text-red-500 text-lg" />
                ) : (
                  <FaRegHeart className="text-gray-700 text-lg" />
                )}
                <span>{(currentReel.likes || 0) + (isLiked ? 1 : 0)}</span>
              </button>
              
              <button className="flex items-center gap-1 text-sm">
                <FaComment className="text-gray-700 text-lg" />
                <span>{comments.length}</span>
              </button>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleShare();
                }}
                className="flex items-center gap-1 text-sm"
              >
                <FaShare className="text-gray-700 text-lg" />
              </button>
            </div>
            
            {/* Comment form */}
            <form onSubmit={handleComment} className="flex gap-2">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 border rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="submit"
                className="bg-purple-600 text-white rounded-full px-4 py-2 text-sm hover:bg-purple-700 transition"
              >
                Post
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ReelModal;
