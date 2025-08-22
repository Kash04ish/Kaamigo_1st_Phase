import React, { useState, useRef } from 'react';
import { FaCloudUploadAlt, FaSpinner } from 'react-icons/fa';
import { MdClose } from 'react-icons/md';
import { auth, db, storage } from '../utils/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@clerk/clerk-react';

const ReelUpload = ({ onUploadSuccess }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [thumbnailType, setThumbnailType] = useState('auto');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const { userId, isSignedIn } = useAuth();

  const categories = [
    "Design",
    "Development",
    "Multimedia",
    "Writing", 
    "Marketing",
    "Admin Support",
    "Consulting",
    "Finance",
    "Data Science"
  ];

  const resetForm = () => {
    setVideoFile(null);
    setVideoPreview('');
    setTitle('');
    setDescription('');
    setCategory('');
    setThumbnailType('auto');
    setError('');
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const toggleModal = () => {
    setIsOpen(!isOpen);
    if (isOpen) {
      resetForm();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check file type
    if (!file.type.includes('video/')) {
      setError('Please upload a video file');
      return;
    }

    // Check file size (max 100MB)
    if (file.size > 100 * 1024 * 1024) {
      setError('Video size must be less than 100MB');
      return;
    }

    setError('');
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isSignedIn) {
      setError('You must be logged in to upload reels');
      return;
    }

    if (!videoFile) {
      setError('Please select a video to upload');
      return;
    }

    if (!title.trim()) {
      setError('Please enter a title');
      return;
    }

    if (!category) {
      setError('Please select a category');
      return;
    }

    try {
      setIsUploading(true);
      setError('');

      // 1. Upload video to Firebase Storage
      const videoStorageRef = ref(storage, `reels/${userId}/${Date.now()}-${videoFile.name}`);
      const videoUploadTask = uploadBytesResumable(videoStorageRef, videoFile);

      // Monitor upload progress
      videoUploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          setError('Upload failed: ' + error.message);
          setIsUploading(false);
        },
        async () => {
          // Get video URL
          const videoUrl = await getDownloadURL(videoUploadTask.snapshot.ref);
          
          // 2. For thumbnail, we're using auto-generated in this example
          // In a real app, you might want to generate a thumbnail from the video
          // or let the user upload a custom thumbnail
          let thumbnailUrl = '';
          
          // For this example, we'll just use a placeholder
          thumbnailUrl = `https://source.unsplash.com/random/400x700/?${encodeURIComponent(category.toLowerCase())}`;

          // 3. Add to Firestore
          const reelData = {
            title,
            description,
            category,
            video_url: videoUrl,
            thumbnail_url: thumbnailUrl,
            user_id: userId,
            created_at: serverTimestamp(),
            likes: 0,
            views: 0,
            comments: []
          };

          await addDoc(collection(db, 'reels'), reelData);
          
          // 4. Reset form and close modal
          resetForm();
          setIsUploading(false);
          setIsOpen(false);
          
          // 5. Notify parent component
          if (onUploadSuccess) {
            onUploadSuccess();
          }
        }
      );
    } catch (error) {
      setError('Upload failed: ' + error.message);
      setIsUploading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Upload Button */}
      <button
        onClick={toggleModal}
        className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-medium py-3 px-6 rounded-lg shadow-md transition duration-300"
      >
        <FaCloudUploadAlt className="text-xl" />
        Upload Your Reel
      </button>

      {/* Upload Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl p-6 m-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">Upload New Reel</h2>
              <button
                onClick={toggleModal}
                disabled={isUploading}
                className="text-gray-500 hover:text-gray-700 transition"
              >
                <MdClose className="text-2xl" />
              </button>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Video Upload */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Video File*
                </label>
                {videoPreview ? (
                  <div className="relative rounded-lg overflow-hidden bg-black aspect-[9/16] flex items-center justify-center mb-2">
                    <video
                      src={videoPreview}
                      className="h-full w-full object-contain"
                      controls
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setVideoFile(null);
                        setVideoPreview('');
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                      className="absolute top-2 right-2 bg-black bg-opacity-70 text-white p-1 rounded-full hover:bg-opacity-100 transition"
                    >
                      <MdClose />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:bg-gray-50 transition"
                  >
                    <FaCloudUploadAlt className="mx-auto text-4xl text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600 mb-1">
                      Click to upload or drag and drop
                    </p>
                    <p className="text-xs text-gray-400">
                      MP4, WebM, or MOV (Max 100MB)
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="video/*"
                  className="hidden"
                  disabled={isUploading}
                />
              </div>

              {/* Title */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title*
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a catchy title for your reel"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  disabled={isUploading}
                  required
                />
              </div>

              {/* Description */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your reel (optional)"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 min-h-[80px]"
                  disabled={isUploading}
                />
              </div>

              {/* Category */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category*
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  disabled={isUploading}
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Upload Progress */}
              {isUploading && (
                <div className="mb-4">
                  <div className="h-2 bg-gray-200 rounded-full mb-2">
                    <div
                      className="h-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-600 text-center">
                    {Math.round(uploadProgress)}% uploaded
                  </p>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={toggleModal}
                  disabled={isUploading}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg transition flex items-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <FaSpinner className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>Upload Reel</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReelUpload;
