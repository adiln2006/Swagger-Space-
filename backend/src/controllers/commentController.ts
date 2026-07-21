import { Response } from 'express';
import { AuthRequest } from '../types';
import Comment from '../models/Comment';
import Api from '../models/Api';
import ActivityLog from '../models/ActivityLog';
import Notification from '../models/Notification';
import User from '../models/User';

// GET /api/apis/:id/comments - Retrieve all comment threads for an API
export const getApiComments = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const comments = await Comment.find({ api: id })
      .populate('user', 'name email role')
      .populate('mentions', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ comments });
  } catch (error) {
    console.error('Get Comments Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching comments' });
  }
};

// POST /api/apis/:id/comments - Add a new comment or nested reply
export const createComment = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { content, parentComment, mentions } = req.body;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content cannot be empty' });
    }

    const apiItem = await Api.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!apiItem) {
      return res.status(404).json({ message: 'API specification not found' });
    }

    const newComment = await Comment.create({
      api: apiItem._id,
      user: req.user._id,
      content: content.trim(),
      parentComment: parentComment || null,
      mentions: mentions || [],
    });

    const populated = await Comment.findById(newComment._id)
      .populate('user', 'name email role')
      .populate('mentions', 'name email');

    // Auto-detect mentions from content string or passed array
    const finalMentions: string[] = mentions && Array.isArray(mentions) ? mentions.map((m) => m.toString()) : [];
    const orgUsers = await User.find({ organization: req.user.organization });
    for (const u of orgUsers) {
      if (content.toLowerCase().includes(`@${u.name.toLowerCase()}`)) {
        if (!finalMentions.includes(u._id.toString())) {
          finalMentions.push(u._id.toString());
        }
      }
    }

    // Create notifications for tagged users
    for (const recipientId of finalMentions) {
      if (recipientId.toString() !== req.user._id.toString()) {
        await Notification.create({
          recipient: recipientId,
          sender: req.user._id,
          type: 'MENTION',
          message: `${req.user.name} tagged you in a comment on API "${apiItem.name}"`,
          link: `/apis/${apiItem._id}`,
        });
      }
    }

    // Log Activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'COMMENT_ADDED',
      details: `User '${req.user.name}' commented on API '${apiItem.name}'.`,
    });

    return res.status(201).json({
      message: 'Comment posted successfully',
      comment: populated,
    });
  } catch (error) {
    console.error('Create Comment Error:', error);
    return res.status(500).json({ message: 'Internal server error posting comment' });
  }
};

// DELETE /api/comments/:commentId - Delete comment
export const deleteComment = async (req: AuthRequest, res: Response) => {
  const { commentId } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Only comment author or Admin can delete
    if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    await Comment.deleteOne({ _id: comment._id });
    // Delete replies as well
    await Comment.deleteMany({ parentComment: comment._id });

    return res.status(200).json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete Comment Error:', error);
    return res.status(500).json({ message: 'Internal server error deleting comment' });
  }
};
