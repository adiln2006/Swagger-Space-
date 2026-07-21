import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Types } from 'mongoose';
import { z } from 'zod';
import User from '../models/User';
import Organization from '../models/Organization';
import Workspace from '../models/Workspace';
import ActivityLog from '../models/ActivityLog';
import { AuthRequest } from '../types';
import { sendPasswordResetEmail } from '../utils/emailService';

// Zod schemas for input validation
export const registerSchema = z.object({
  body: z.object({
    organizationName: z.string().min(2, 'Organization name must be at least 2 characters'),
    userName: z.string().min(2, 'User name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
  }),
});

const signToken = (id: string): string => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretkeyforswaggerspaceauth123', {
    expiresIn: '24h',
  });
};

export const register = async (req: Request, res: Response) => {
  const { organizationName, userName, email, password } = req.body;

  try {
    // 1. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email address already registered' });
    }

    // 2. Pre-generate IDs for referential integrity
    const orgId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    const workspaceId = new Types.ObjectId();

    // 3. Create Organization
    const newOrg = new Organization({
      _id: orgId,
      name: organizationName,
      createdBy: userId,
    });

    // 4. Create Default Workspace
    const newWorkspace = new Workspace({
      _id: workspaceId,
      name: `${organizationName} Default Workspace`,
      organization: orgId,
      createdBy: userId,
      status: 'Active',
    });

    // 5. Create Admin User
    const newUser = new User({
      _id: userId,
      name: userName,
      email,
      password,
      role: 'Admin',
      organization: orgId,
      status: 'Active',
    });

    // Save all to database
    await newOrg.save();
    await newWorkspace.save();
    await newUser.save();

    // Log the registration activity
    await ActivityLog.create({
      user: userId,
      action: 'ORGANIZATION_REGISTERED',
      details: `Organization '${organizationName}' registered by '${userName}' (Admin). Default workspace created.`,
    });

    // Sign JWT Token
    const token = signToken(newUser._id.toString());

    return res.status(201).json({
      message: 'Organization and Admin registered successfully',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        jobTitle: newUser.jobTitle,
        profilePicture: newUser.profilePicture,
      },
      organization: {
        id: newOrg._id,
        name: newOrg.name,
      },
      workspace: {
        id: newWorkspace._id,
        name: newWorkspace.name,
        status: newWorkspace.status,
        createdAt: newWorkspace.createdAt,
      },
    });
  } catch (error) {
    console.error('Registration Error:', error);
    return res.status(500).json({ message: 'Internal server error during registration' });
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  try {
    // Check if user exists and fetch password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status === 'Inactive') {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact an admin.' });
    }

    // Validate password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Fetch org and workspace contexts
    const org = await Organization.findById(user.organization);
    const workspace = await Workspace.findOne({ organization: user.organization });

    // Log activity
    await ActivityLog.create({
      user: user._id,
      action: 'USER_LOGIN',
      details: `User '${user.name}' logged in successfully.`,
    });

    const token = signToken(user._id.toString());

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        jobTitle: user.jobTitle,
        profilePicture: user.profilePicture,
      },
      organization: org ? {
        id: org._id,
        name: org.name,
      } : null,
      workspace: workspace ? {
        id: workspace._id,
        name: workspace.name,
        status: workspace.status,
        createdAt: workspace.createdAt,
      } : null,
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ message: 'Internal server error during login' });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const org = await Organization.findById(req.user.organization);
    const workspace = await Workspace.findOne({ organization: req.user.organization });

    return res.status(200).json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        status: req.user.status,
        jobTitle: req.user.jobTitle,
        profilePicture: req.user.profilePicture,
      },
      organization: org ? {
        id: org._id,
        name: org.name,
      } : null,
      workspace: workspace ? {
        id: workspace._id,
        name: workspace.name,
        status: workspace.status,
        createdAt: workspace.createdAt,
      } : null,
    });
  } catch (error) {
    console.error('Get Me Error:', error);
    return res.status(500).json({ message: 'Internal server error retrieving user details' });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      // Security measure: Do not disclose whether email exists.
      return res.status(200).json({
        message: 'If the email matches a registered account, a reset code has been sent.',
      });
    }

    // Generate token
    const rawResetToken = crypto.randomBytes(32).toString('hex');
    const hashedResetToken = crypto.createHash('sha256').update(rawResetToken).digest('hex');

    user.passwordResetToken = hashedResetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour expiration
    await user.save();

    const resetUrl = `http://localhost:5173/reset-password/${rawResetToken}`;
    console.log(`[MOCK EMAIL] Password Reset Link: ${resetUrl}`);

    // Send HTML Password Reset Email via Nodemailer matching blue lock reference design
    sendPasswordResetEmail(user.email, user.name, resetUrl);

    // Return the reset token to facilitate user manual testing without an actual SMTP client setup
    return res.status(200).json({
      message: 'If the email matches a registered account, a reset code has been sent.',
      devMockToken: rawResetToken, // Supplied strictly for testing purposes as specified
    });
  } catch (error) {
    console.error('Forgot Password Error:', error);
    return res.status(500).json({ message: 'Internal server error during password reset request' });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  const { token } = req.params;
  const { password } = req.body;

  try {
    const hashedResetToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedResetToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+password');

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired' });
    }

    // Update password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    await ActivityLog.create({
      user: user._id,
      action: 'PASSWORD_RESET',
      details: `Password for user '${user.name}' was reset successfully.`,
    });

    return res.status(200).json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset Password Error:', error);
    return res.status(500).json({ message: 'Internal server error resetting password' });
  }
};
