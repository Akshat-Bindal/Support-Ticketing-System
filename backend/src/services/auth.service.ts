import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { signToken } from '../utils/jwt';

export const register = async (data: { name: string; email: string; password: string }) => {
  if (await User.exists({ email: data.email })) throw new ApiError(409, 'Email already registered');

  const passwordHash = await bcrypt.hash(data.password, 12);
  // role is ALWAYS 'user' here; admins are created via the seed script only
  const user = await User.create({ name: data.name, email: data.email, passwordHash, role: 'user' });
  return { user, token: signToken({ sub: user.id, role: 'user' }) };
};

export const login = async (data: { email: string; password: string }) => {
  const user = await User.findOne({ email: data.email }).select('+passwordHash');
  const valid = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
  if (!user || !valid) throw new ApiError(401, 'Invalid email or password'); // same message for both cases

  return { user, token: signToken({ sub: user.id, role: user.role as 'user' | 'admin' }) };
};
