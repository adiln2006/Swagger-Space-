import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../types';
import User from '../models/User';
import ActivityLog from '../models/ActivityLog';
import { sendInviteEmail } from '../utils/emailService';

// Zod validation schemas
export const createUserSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    jobTitle: z.string().optional(),
    role: z.enum(['Admin', 'Editor', 'Viewer'], {
      errorMap: () => ({ message: "Role must be 'Admin', 'Editor', or 'Viewer'" }),
    }),
  }),
});

export const updateUserSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    jobTitle: z.string().optional(),
    role: z.enum(['Admin', 'Editor', 'Viewer']),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    jobTitle: z.string().optional(),
    profilePicture: z.string().optional(),
  }),
});

// Admin list users with pagination, filtering & search
export const getUsers = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const search = req.query.search as string;
    const role = req.query.role as string;
    const status = req.query.status as string;

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    // Filter by organization
    const filterQuery: any = {
      organization: req.user.organization,
    };

    // Role filtering
    if (role && ['Admin', 'Editor', 'Viewer'].includes(role)) {
      filterQuery.role = role;
    }

    // Status filtering
    if (status && ['Active', 'Inactive'].includes(status)) {
      filterQuery.status = status;
    }

    // Search query matches name, email, or jobTitle
    if (search) {
      filterQuery.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { jobTitle: { $regex: search, $options: 'i' } },
      ];
    }

    const totalUsers = await User.countDocuments(filterQuery);
    const users = await User.find(filterQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      users,
      pagination: {
        total: totalUsers,
        page,
        limit,
        pages: Math.ceil(totalUsers / limit),
      },
    });
  } catch (error) {
    console.error('Get Users Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching users' });
  }
};

// Admin create / invite user
export const createUser = async (req: AuthRequest, res: Response) => {
  const { name, email, password, jobTitle, role } = req.body;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Check if email already exists globally
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Create user belonging to the admin's organization
    const newUser = await User.create({
      name,
      email,
      password,
      jobTitle: jobTitle || '',
      role,
      organization: req.user.organization,
      status: 'Active',
    });

    // Send HTML Invitation Email via Nodemailer matching reference design
    sendInviteEmail(
      email,
      name,
      role,
      'Mathcoms Default Workspace',
      req.user.name,
      req.user.email
    );

    // Log the user invite/create activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'USER_CREATED',
      details: `Admin '${req.user.name}' created user '${name}' (${email}) with role '${role}'.`,
    });

    // Clean sensitive password field
    const userResponse = newUser.toObject();
    delete userResponse.password;

    return res.status(201).json({
      message: 'User created successfully',
      user: userResponse,
    });
  } catch (error) {
    console.error('Create User Error:', error);
    return res.status(500).json({ message: 'Internal server error creating user' });
  }
};

// Admin update user details (name, jobTitle, role)
export const updateUser = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, jobTitle, role } = req.body;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Ensure the target user is in the same organization
    const userToUpdate = await User.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!userToUpdate) {
      return res.status(404).json({ message: 'User not found in your organization' });
    }

    // Admin safety: prevent self role downgrade from Admin if they are the only Admin
    if (userToUpdate._id.toString() === req.user._id.toString() && role !== 'Admin') {
      const adminCount = await User.countDocuments({
        organization: req.user.organization,
        role: 'Admin',
        status: 'Active',
      });
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'Cannot downgrade the only active administrator account.' });
      }
    }

    const previousRole = userToUpdate.role;
    userToUpdate.name = name;
    userToUpdate.jobTitle = jobTitle || '';
    userToUpdate.role = role;

    await userToUpdate.save();

    await ActivityLog.create({
      user: req.user._id,
      action: 'USER_UPDATED',
      details: `Admin '${req.user.name}' updated user '${userToUpdate.name}' (Role changed from '${previousRole}' to '${role}').`,
    });

    return res.status(200).json({
      message: 'User updated successfully',
      user: userToUpdate,
    });
  } catch (error) {
    console.error('Update User Error:', error);
    return res.status(500).json({ message: 'Internal server error updating user' });
  }
};

// Admin toggle user status (Active / Inactive)
export const toggleUserStatus = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const userToToggle = await User.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!userToToggle) {
      return res.status(404).json({ message: 'User not found in your organization' });
    }

    // Prevent deactivating own account
    if (userToToggle._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Deactivating your own administrator account is prohibited' });
    }

    const nextStatus = userToToggle.status === 'Active' ? 'Inactive' : 'Active';
    userToToggle.status = nextStatus;
    await userToToggle.save();

    await ActivityLog.create({
      user: req.user._id,
      action: 'USER_STATUS_TOGGLED',
      details: `Admin '${req.user.name}' changed user status of '${userToToggle.name}' to '${nextStatus}'.`,
    });

    return res.status(200).json({
      message: `User account is now ${nextStatus.toLowerCase()}`,
      user: userToToggle,
    });
  } catch (error) {
    console.error('Toggle Status Error:', error);
    return res.status(500).json({ message: 'Internal server error updating user status' });
  }
};

// Admin delete user
export const deleteUser = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const userToDelete = await User.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!userToDelete) {
      return res.status(404).json({ message: 'User not found in your organization' });
    }

    // Prevent deleting own account
    if (userToDelete._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Deleting your own administrator account is prohibited' });
    }

    await User.deleteOne({ _id: userToDelete._id });

    await ActivityLog.create({
      user: req.user._id,
      action: 'USER_DELETED',
      details: `Admin '${req.user.name}' deleted user '${userToDelete.name}' (${userToDelete.email}).`,
    });

    return res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete User Error:', error);
    return res.status(500).json({ message: 'Internal server error deleting user' });
  }
};

// Self update profile (Any role: Admin, Editor, Viewer)
export const updateSelfProfile = async (req: AuthRequest, res: Response) => {
  const { name, jobTitle, profilePicture } = req.body;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User profile not found' });
    }

    user.name = name;
    if (jobTitle !== undefined) user.jobTitle = jobTitle;
    if (profilePicture !== undefined) user.profilePicture = profilePicture;

    await user.save();

    await ActivityLog.create({
      user: user._id,
      action: 'PROFILE_UPDATED',
      details: `User '${user.name}' updated profile details.`,
    });

    return res.status(200).json({
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    return res.status(500).json({ message: 'Internal server error updating profile' });
  }
};
