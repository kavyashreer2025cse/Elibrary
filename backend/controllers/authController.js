const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { evaluateAchievements } = require('../utils/achievements');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

const formatUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  username: user.username,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  coverBanner: user.coverBanner,
  bio: user.bio,
  favouriteGenre: user.favouriteGenre,
  booksReadCount: user.booksReadCount,
  readingStreak: user.readingStreak,
  profileSetupComplete: user.profileSetupComplete,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { fullName, username, email, password, confirmPassword } = req.body;

    if (!fullName || !username || !email || !password || !confirmPassword) {
      return res.status(400).json({ message: 'Please fill in all required fields.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    if (!/^[a-z0-9_.]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        message: 'Username must be 3-30 characters and contain only letters, numbers, dots, or underscores.',
      });
    }

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const existingUsername = await User.findOne({ username: cleanUsername });
    if (existingUsername) {
      return res.status(409).json({ message: 'This username is already taken.' });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      username: cleanUsername,
      email: cleanEmail,
      password,
      role: 'member',
    });

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide both email/username and password.' });
    }

    const identifier = email.trim().toLowerCase();
    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated by an administrator.' });
    }

    // Update reading streak simply based on last login day
    const now = new Date();
    const last = user.lastActiveDate ? new Date(user.lastActiveDate) : null;
    if (last) {
      const diffDays = Math.floor((now.setHours(0, 0, 0, 0) - last.setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        user.readingStreak = (user.readingStreak || 0) + 1;
      } else if (diffDays > 1) {
        user.readingStreak = 1;
      }
    } else {
      user.readingStreak = 1;
    }
    user.lastActiveDate = new Date();
    await user.save();
    await evaluateAchievements(user._id);

    const token = generateToken(user._id);

    res.json({
      message: 'Welcome back!',
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ user: formatUser(user) });
  } catch (error) {
    next(error);
  }
};

// @desc    Basic forgot password - generates a reset token for demo/learning
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Please enter your registered email address.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'No account found with that email address.' });
    }

    const resetToken = crypto.randomBytes(16).toString('hex');
    user.resetToken = resetToken;
    user.resetTokenExpire = new Date(Date.now() + 30 * 60 * 1000); // 30 min
    await user.save();

    // Note: No external email service per project requirements.
    // We return the reset code directly for this learning-level implementation.
    res.json({
      message: 'Reset code generated! Use this code below to set a new password (valid for 30 minutes).',
      resetToken,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { email, resetToken, newPassword, confirmPassword } = req.body;

    if (!email || !resetToken || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      resetToken: resetToken.trim(),
      resetTokenExpire: { $gt: new Date() },
    }).select('+resetToken +resetTokenExpire +password');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset code.' });
    }

    user.password = newPassword;
    user.resetToken = '';
    user.resetTokenExpire = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, forgotPassword, resetPassword };
