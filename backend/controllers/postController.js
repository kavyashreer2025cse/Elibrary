const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Follow = require('../models/Follow');
const { createNotification } = require('../utils/notifications');
const { evaluateAchievements } = require('../utils/achievements');

const extractTags = (text = '') => {
  const matches = text.match(/#[a-zA-Z0-9_]+/g) || [];
  return [...new Set(matches.map((t) => t.slice(1).toLowerCase()))];
};

// @desc    Get community feed posts with sorting & pagination
// @route   GET /api/posts
// @access  Public (optionalAuth)
const getPosts = async (req, res, next) => {
  try {
    const { sort = 'recent', page = 1, limit = 8, bookId, userId, bookmarked } = req.query;

    const filter = {};
    if (bookId) filter.book = bookId;
    if (userId) filter.user = userId;
    if (bookmarked === 'true' && req.user) {
      filter.bookmarks = req.user._id;
    }

    if (sort === 'following' && req.user) {
      const follows = await Follow.find({ follower: req.user._id }).select('following');
      const followingIds = follows.map((f) => f.following);
      followingIds.push(req.user._id);
      filter.user = { $in: followingIds };
    }

    const skip = (Math.max(Number(page), 1) - 1) * Number(limit);

    let posts;
    const total = await Post.countDocuments(filter);

    if (sort === 'popular') {
      const allPosts = await Post.find(filter)
        .populate('user', 'fullName username avatar favouriteGenre')
        .populate('book', 'title author coverImage genre averageRating')
        .lean();
      allPosts.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0) || new Date(b.createdAt) - new Date(a.createdAt));
      posts = allPosts.slice(skip, skip + Number(limit));
    } else {
      posts = await Post.find(filter)
        .populate('user', 'fullName username avatar favouriteGenre')
        .populate('book', 'title author coverImage genre averageRating')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean();
    }

    res.json({
      posts,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      hasMore: skip + posts.length < total,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res, next) => {
  try {
    const { caption, bookId, visibility } = req.body;
    if (!caption || !caption.trim()) {
      return res.status(400).json({ message: 'Please write a caption for your post.' });
    }

    const image = req.file ? `/uploads/${req.file.filename}` : '';
    const tags = extractTags(caption);

    const post = await Post.create({
      user: req.user._id,
      book: bookId || null,
      caption: caption.trim(),
      image,
      tags,
      visibility: visibility === 'followers' ? 'followers' : 'public',
    });

    await evaluateAchievements(req.user._id);

    const populated = await Post.findById(post._id)
      .populate('user', 'fullName username avatar favouriteGenre')
      .populate('book', 'title author coverImage genre averageRating');

    res.status(201).json({ message: 'Post shared!', post: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own post
// @route   PUT /api/posts/:id
// @access  Private
const updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (post.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own posts.' });
    }

    const { caption, bookId, visibility } = req.body;
    if (caption !== undefined) {
      if (!caption.trim()) {
        return res.status(400).json({ message: 'Caption cannot be empty.' });
      }
      post.caption = caption.trim();
      post.tags = extractTags(caption);
    }
    if (bookId !== undefined) post.book = bookId || null;
    if (visibility !== undefined) post.visibility = visibility === 'followers' ? 'followers' : 'public';
    if (req.file) post.image = `/uploads/${req.file.filename}`;

    await post.save();

    const populated = await Post.findById(post._id)
      .populate('user', 'fullName username avatar favouriteGenre')
      .populate('book', 'title author coverImage genre averageRating');

    res.json({ message: 'Post updated!', post: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete own post (or admin)
// @route   DELETE /api/posts/:id
// @access  Private
const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (post.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own posts.' });
    }

    await Promise.all([
      Comment.deleteMany({ post: post._id }),
      Post.deleteOne({ _id: post._id }),
    ]);

    res.json({ message: 'Post deleted.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle like on a post (prevents duplicate likes)
// @route   POST /api/posts/:id/like
// @access  Private
const toggleLike = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const userId = req.user._id;
    const alreadyLiked = post.likes.some((id) => id.toString() === userId.toString());

    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId.toString());
    } else {
      post.likes.push(userId);
      await createNotification({
        recipient: post.user,
        sender: userId,
        type: 'like',
        post: post._id,
        message: `${req.user.fullName} liked your post.`,
      });
    }

    await post.save();
    res.json({
      liked: !alreadyLiked,
      likesCount: post.likes.length,
      likes: post.likes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle bookmark on a post
// @route   POST /api/posts/:id/bookmark
// @access  Private
const toggleBookmark = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const userId = req.user._id;
    const alreadySaved = post.bookmarks.some((id) => id.toString() === userId.toString());

    if (alreadySaved) {
      post.bookmarks = post.bookmarks.filter((id) => id.toString() !== userId.toString());
    } else {
      post.bookmarks.push(userId);
    }

    await post.save();
    res.json({
      bookmarked: !alreadySaved,
      bookmarksCount: post.bookmarks.length,
      bookmarks: post.bookmarks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Increment share count
// @route   POST /api/posts/:id/share
// @access  Private
const sharePost = async (req, res, next) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { sharesCount: 1 } },
      { new: true }
    );
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }
    res.json({ sharesCount: post.sharesCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Report inappropriate post
// @route   POST /api/posts/:id/report
// @access  Private
const reportPost = async (req, res, next) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { isReported: true, reportReason: (req.body.reason || 'Reported by community member').trim() },
      { new: true }
    );
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }
    res.json({ message: 'Post has been reported for moderator review.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPosts,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  toggleBookmark,
  sharePost,
  reportPost,
};
