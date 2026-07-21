import { Response } from 'express';
import { AuthRequest } from '../types';
import ActivityLog from '../models/ActivityLog';
import User from '../models/User';

export const getActivityLogs = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Fetch all user IDs in the user's organization to restrict activity visibility
    const usersInOrg = await User.find({ organization: req.user.organization }).select('_id');
    const userIds = usersInOrg.map((u) => u._id);

    // Fetch logs relating to org users, limited to 15 entries
    const logs = await ActivityLog.find({ user: { $in: userIds } })
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .limit(15);

    return res.status(200).json({ logs });
  } catch (error) {
    console.error('Get Activity Logs Error:', error);
    return res.status(500).json({ message: 'Internal server error retrieving activities' });
  }
};
