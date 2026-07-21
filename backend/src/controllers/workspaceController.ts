import { Response } from 'express';
import { AuthRequest } from '../types';
import Workspace from '../models/Workspace';
import Organization from '../models/Organization';

export const getCurrentWorkspace = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Fetch workspace associated with user's organization
    const workspace = await Workspace.findOne({ organization: req.user.organization });
    if (!workspace) {
      return res.status(404).json({ message: 'No active workspace found for this organization' });
    }

    const org = await Organization.findById(req.user.organization);

    return res.status(200).json({
      workspace: {
        id: workspace._id,
        name: workspace.name,
        status: workspace.status,
        createdAt: workspace.createdAt,
      },
      organization: org ? {
        id: org._id,
        name: org.name,
      } : null,
    });
  } catch (error) {
    console.error('Get Workspace Error:', error);
    return res.status(500).json({ message: 'Internal server error retrieving workspace details' });
  }
};
