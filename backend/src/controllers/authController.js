import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ROLES, User } from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  res.json({
    token,
    user: user.toSafeJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

export const listContractors = asyncHandler(async (_req, res) => {
  const contractors = await User.find({ role: ROLES.CONTRACTOR })
    .select('name email role')
    .sort({ name: 1 })
    .lean();

  res.json({
    contractors: contractors.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      email: c.email,
      role: c.role,
    })),
  });
});
