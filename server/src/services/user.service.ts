import { userRepository } from '../repositories/user.repository.js';

export const userService = {
  async list() {
    return userRepository.findAll();
  },
};
