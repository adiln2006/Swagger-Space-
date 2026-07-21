import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';

export const restrictTo = (...roles: Array<'Admin' | 'Editor' | 'Viewer'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role '${req.user.role}' is not authorized to access this resource`,
      });
    }

    return next();
  };
};
