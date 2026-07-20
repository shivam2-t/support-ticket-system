import type { Request, Response } from 'express';
import { userService } from '../services/user.service.js';

export async function listUsers(_req: Request, res: Response): Promise<void> {
  const users = await userService.list();
  res.status(200).json({ data: users });
}
