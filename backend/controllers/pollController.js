const Poll = require('../models/Poll');

// @desc    Get all community polls and discussions
// @route   GET /api/polls
// @access  Public
const getPolls = async (req, res, next) => {
  try {
    const { type } = req.query;
    const filter = {};
    if (type === 'poll' || type === 'discussion') {
      filter.type = type;
    }

    const polls = await Poll.find(filter)
      .populate('creator', 'fullName username avatar favouriteGenre')
      .populate('replies.user', 'fullName username avatar')
      .sort({ createdAt: -1 });

    res.json({ polls });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a poll or discussion
// @route   POST /api/polls
// @access  Private
const createPoll = async (req, res, next) => {
  try {
    const { question, description, type = 'poll', options = [], tags = [] } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ message: 'Please enter a question or topic title.' });
    }

    let formattedOptions = [];
    if (type === 'poll') {
      const cleanOptions = options
        .map((opt) => (typeof opt === 'string' ? opt.trim() : opt?.text?.trim()))
        .filter(Boolean);

      if (cleanOptions.length < 2) {
        return res.status(400).json({ message: 'A poll must have at least 2 options.' });
      }
      formattedOptions = cleanOptions.slice(0, 6).map((text) => ({ text, votes: [] }));
    }

    const poll = await Poll.create({
      creator: req.user._id,
      question: question.trim(),
      description: (description || '').trim(),
      type: type === 'discussion' ? 'discussion' : 'poll',
      options: formattedOptions,
      tags: Array.isArray(tags) ? tags.slice(0, 5) : [],
    });

    const populated = await Poll.findById(poll._id).populate(
      'creator',
      'fullName username avatar favouriteGenre'
    );

    res.status(201).json({
      message: type === 'discussion' ? 'Discussion started!' : 'Poll created!',
      poll: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Vote on a poll (prevents duplicate voting)
// @route   POST /api/polls/:id/vote
// @access  Private
const votePoll = async (req, res, next) => {
  try {
    const { optionId } = req.body;
    const poll = await Poll.findById(req.params.id);
    if (!poll || poll.type !== 'poll') {
      return res.status(404).json({ message: 'Poll not found.' });
    }

    const userId = req.user._id.toString();
    const alreadyVoted = poll.options.some((opt) =>
      opt.votes.some((v) => v.toString() === userId)
    );
    if (alreadyVoted) {
      return res.status(400).json({ message: 'You have already voted in this poll.' });
    }

    const option = poll.options.id(optionId);
    if (!option) {
      return res.status(404).json({ message: 'Selected option not found.' });
    }

    option.votes.push(req.user._id);
    await poll.save();

    const populated = await Poll.findById(poll._id)
      .populate('creator', 'fullName username avatar favouriteGenre')
      .populate('replies.user', 'fullName username avatar');

    res.json({ message: 'Vote recorded!', poll: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle upvote on a poll or discussion
// @route   POST /api/polls/:id/upvote
// @access  Private
const toggleUpvotePoll = async (req, res, next) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    const userId = req.user._id.toString();
    const exists = poll.upvotes.some((id) => id.toString() === userId);
    if (exists) {
      poll.upvotes = poll.upvotes.filter((id) => id.toString() !== userId);
    } else {
      poll.upvotes.push(req.user._id);
    }

    await poll.save();
    res.json({ upvoted: !exists, upvotes: poll.upvotes, upvotesCount: poll.upvotes.length });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a reply to a discussion/poll
// @route   POST /api/polls/:id/reply
// @access  Private
const addReply = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Reply cannot be empty.' });
    }

    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      return res.status(404).json({ message: 'Discussion not found.' });
    }

    poll.replies.push({ user: req.user._id, text: text.trim() });
    await poll.save();

    const populated = await Poll.findById(poll._id)
      .populate('creator', 'fullName username avatar favouriteGenre')
      .populate('replies.user', 'fullName username avatar');

    res.status(201).json({ message: 'Reply posted!', poll: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete own poll or discussion (or admin)
// @route   DELETE /api/polls/:id
// @access  Private
const deletePoll = async (req, res, next) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    if (poll.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this item.' });
    }

    await Poll.deleteOne({ _id: poll._id });
    res.json({ message: 'Deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPolls,
  createPoll,
  votePoll,
  toggleUpvotePoll,
  addReply,
  deletePoll,
};
