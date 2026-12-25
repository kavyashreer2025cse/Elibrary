const Notification = require('../models/Notification');

const createNotification = async ({ recipient, sender, type, message, post = null, book = null, review = null }) => {
  if (!recipient || !sender) return;
  if (recipient.toString() === sender.toString()) return;

  try {
    await Notification.create({
      recipient,
      sender,
      type,
      message,
      post,
      book,
      review,
    });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
  }
};

module.exports = { createNotification };
