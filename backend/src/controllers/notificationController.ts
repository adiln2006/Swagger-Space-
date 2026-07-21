import { Response } from 'express';
import { AuthRequest } from '../types';
import Notification from '../models/Notification';

// GET /api/notifications - Retrieve current user notifications
export const getUserNotifications = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const notifications = await Notification.find({ recipient: req.user._id })
      .populate('sender', 'name email role')
      .sort({ createdAt: -1 })
      .limit(20);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });

    return res.status(200).json({ notifications, unreadCount });
  } catch (error) {
    console.error('Get Notifications Error:', error);
    return res.status(500).json({ message: 'Internal server error retrieving notifications' });
  }
};

// PATCH /api/notifications/:id/read - Mark single notification as read
export const markAsRead = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    return res.status(200).json({ message: 'Notification marked as read', notification });
  } catch (error) {
    console.error('Mark Read Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

// PATCH /api/notifications/read-all - Mark all user notifications as read
export const markAllAsRead = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark All Read Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
