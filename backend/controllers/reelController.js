const { db } = require("../utils/firebase");

// Get all reels with pagination and filtering
exports.getReels = async (req, res) => {
  try {
    const { category, limit = 20, page = 1 } = req.query;
    
    // Create a base query
    let reelsRef = db.collection("reels");
    
    // Apply category filter if provided
    if (category && category !== "All") {
      reelsRef = reelsRef.where("category", "==", category);
    }
    
    // Order by created_at timestamp descending (newest first)
    reelsRef = reelsRef.orderBy("created_at", "desc");
    
    // Apply pagination
    const startAt = (page - 1) * parseInt(limit);
    const snapshot = await reelsRef.limit(parseInt(limit)).offset(startAt).get();
    
    if (snapshot.empty) {
      return res.status(200).json({ reels: [] });
    }
    
    const reels = [];
    snapshot.forEach(doc => {
      reels.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    res.status(200).json({ reels });
  } catch (error) {
    console.error("Error fetching reels:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Get a single reel by ID
exports.getReelById = async (req, res) => {
  try {
    const reelId = req.params.id;
    const reelDoc = await db.collection("reels").doc(reelId).get();
    
    if (!reelDoc.exists) {
      return res.status(404).json({ message: "Reel not found" });
    }
    
    res.status(200).json({ 
      id: reelDoc.id,
      ...reelDoc.data()
    });
  } catch (error) {
    console.error("Error fetching reel:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Create a new reel
exports.createReel = async (req, res) => {
  try {
    const { title, description, category, tags, thumbnail_url, video_url } = req.body;
    
    // Validate required fields
    if (!title || !category || !thumbnail_url || !video_url) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    
    // Create new reel document
    const newReel = {
      title,
      description: description || "",
      category,
      tags: tags || [],
      user_id: req.user.id, // From auth middleware
      thumbnail_url,
      video_url,
      likes: 0,
      shares: 0,
      comments: [],
      created_at: new Date().toISOString()
    };
    
    const reelRef = await db.collection("reels").add(newReel);
    
    res.status(201).json({
      id: reelRef.id,
      ...newReel
    });
  } catch (error) {
    console.error("Error creating reel:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Like a reel
exports.likeReel = async (req, res) => {
  try {
    const reelId = req.params.id;
    const userId = req.user.id; // From auth middleware
    
    // Get the reel document
    const reelRef = db.collection("reels").doc(reelId);
    const reelDoc = await reelRef.get();
    
    if (!reelDoc.exists) {
      return res.status(404).json({ message: "Reel not found" });
    }
    
    // Check if user already liked
    const likesRef = db.collection("reel_likes");
    const existingLike = await likesRef
      .where("reel_id", "==", reelId)
      .where("user_id", "==", userId)
      .get();
    
    if (!existingLike.empty) {
      // User already liked this reel - unlike it
      await likesRef.doc(existingLike.docs[0].id).delete();
      
      // Decrement likes count
      await reelRef.update({
        likes: (reelDoc.data().likes || 0) - 1
      });
      
      return res.status(200).json({ 
        message: "Reel unliked successfully",
        liked: false
      });
    }
    
    // Add new like
    await likesRef.add({
      reel_id: reelId,
      user_id: userId,
      created_at: new Date().toISOString()
    });
    
    // Increment likes count
    await reelRef.update({
      likes: (reelDoc.data().likes || 0) + 1
    });
    
    res.status(200).json({ 
      message: "Reel liked successfully",
      liked: true
    });
  } catch (error) {
    console.error("Error liking reel:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Add comment to reel
exports.addComment = async (req, res) => {
  try {
    const reelId = req.params.id;
    const userId = req.user.id; // From auth middleware
    const { text } = req.body;
    
    if (!text || text.trim() === "") {
      return res.status(400).json({ message: "Comment text is required" });
    }
    
    const reelRef = db.collection("reels").doc(reelId);
    const reelDoc = await reelRef.get();
    
    if (!reelDoc.exists) {
      return res.status(404).json({ message: "Reel not found" });
    }
    
    const newComment = {
      id: Date.now().toString(), // Simple ID generation
      user_id: userId,
      text,
      created_at: new Date().toISOString()
    };
    
    const comments = reelDoc.data().comments || [];
    comments.push(newComment);
    
    await reelRef.update({ comments });
    
    res.status(201).json({
      message: "Comment added successfully",
      comment: newComment
    });
  } catch (error) {
    console.error("Error adding comment:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Share reel
exports.shareReel = async (req, res) => {
  try {
    const reelId = req.params.id;
    
    const reelRef = db.collection("reels").doc(reelId);
    const reelDoc = await reelRef.get();
    
    if (!reelDoc.exists) {
      return res.status(404).json({ message: "Reel not found" });
    }
    
    // Increment share count
    await reelRef.update({
      shares: (reelDoc.data().shares || 0) + 1
    });
    
    res.status(200).json({ message: "Share count updated" });
  } catch (error) {
    console.error("Error updating share count:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
