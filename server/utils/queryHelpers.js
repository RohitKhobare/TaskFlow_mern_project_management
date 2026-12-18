import mongoose from 'mongoose';
import Task from '../models/Task.js';

/** Escape user input before using it inside a MongoDB regular expression. */
export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Normalise page/limit query values into safe positive numbers. */
export function parsePagination(query, { defaultLimit = 9, maxLimit = 50 } = {}) {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const requestedLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(Math.max(requestedLimit, 1), maxLimit);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

export function buildPagination(total, page, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  };
}

export function toObjectId(value) {
  return value instanceof mongoose.Types.ObjectId
    ? value
    : new mongoose.Types.ObjectId(String(value));
}

/**
 * Adds real task counts and progress to lean project documents using one
 * grouped aggregation (no N+1 queries).
 */
export async function addProjectStats(projects, ownerId) {
  if (!projects.length) return [];

  const projectIds = projects.map((project) => toObjectId(project._id));
  const rows = await Task.aggregate([
    { $match: { owner: toObjectId(ownerId), project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        taskCount: { $sum: 1 },
        completedTasks: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
        },
      },
    },
  ]);

  const statsByProject = new Map(rows.map((row) => [String(row._id), row]));

  return projects.map((project) => {
    const stats = statsByProject.get(String(project._id));
    const taskCount = stats?.taskCount || 0;
    const completedTasks = stats?.completedTasks || 0;

    return {
      ...project,
      taskCount,
      completedTasks,
      progress: taskCount ? Math.round((completedTasks / taskCount) * 100) : 0,
    };
  });
}
