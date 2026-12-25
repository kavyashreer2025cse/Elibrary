const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { createNotification } = require('../utils/notifications');

// @desc    Get comments for a post
// @route   GET /api/comments/:postId
// @access  Public
const getCommentsByPost = async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.postId })
      .populate('user', 'fullName username avatar')
      .sort({ createdAt: 1 });

    res.json({ comments });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a comment or reply to a post
// @route   POST /api/comments/:postId
// @access  Private
const addComment = async (req, res, next) => {
  try {
    const { text, parentComment } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text cannot be empty.' });
    }

    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    let parentDoc = null;
    if (parentComment) {
      parentDoc = await Comment.findById(parentComment);
      if (!parentDoc) {
        return res.status(404).json({ message: 'Parent comment not found.' });
      }
    }

    const comment = await Comment.create({
      post: post._id,
      user: req.user._id,
      parentComment: parentDoc ? parentDoc._id : null,
      text: text.trim(),
    });

    post.commentsCount = await Comment.countDocuments({ post: post._id });
    await post.save();

    if (parentDoc) {
      await createNotification({
        recipient: parentDoc.user,
        sender: req.user._id,
        type: 'reply',
        post: post._id,
        message: `${req.user.fullName} replied to your comment.`,
      });
    } else {
      await createNotification({
        recipient: post.user,
        sender: req.user._id,
        type: 'comment',
        post: post._id,
        message: `${req.user.fullName} commented on your post.`,
      });
    }

    const populated = await Comment.findById(comment._id).populate('user', 'fullName username avatar');

    res.status(201).json({
      message: 'Comment added!',
      comment: populated,
      commentsCount: post.commentsCount,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own comment
// @route   PUT /api/comments/:id
// @access  Private
const updateComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }

    if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own comments.' });
    }

    if (!req.body.text || !req.body.text.trim()) {
      return res.status(400).json({ message: 'Comment text cannot be empty.' });
    }

    comment.text = req.body.text.trim();
    await comment.save();

    const populated = await Comment.findById(comment._id).populate('user', 'fullName username avatar');
    res.json({ message: 'Comment updated!', comment: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete own comment (or admin)
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }

    if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own comments.' });
    }

    const postId = comment.post;
    await Comment.deleteMany({ $or: [{ _id: comment._id }, { parentComment: comment._id }] });

    const commentsCount = await Comment.countDocuments({ post: postId });
    await Post.findByIdAndUpdate(postId, { commentsCount });

    res.json({ message: 'Comment deleted.', commentsCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Report comment
// @route   POST /api/comments/:id/report
// @access  Private
const reportComment = async (req, res, next) => {
  try {
    const comment = await Comment.findByIdAndUpdate(
      req.params.id,
      { isReported: true, reportReason: (req.body.reason || 'Reported by community member').trim() },
      { new: true }
    );
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }
    res.json({ message: 'Comment reported for review.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCommentsByPost, addComment, updateComment, deleteComment, reportComment };
