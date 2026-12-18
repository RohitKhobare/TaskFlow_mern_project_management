import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  addProjectStats,
  buildPagination,
  escapeRegex,
  parsePagination,
} from '../utils/queryHelpers.js';

const PROJECT_SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  name_asc: { name: 1, _id: 1 },
  deadline: { dueDate: 1, _id: 1 },
};

function withStats(project) {
  return addProjectStats([project.toJSON ? project.toJSON() : project], project.owner);
}

function isTransactionUnsupported(error) {
  return (
    error?.code === 20 ||
    error?.code === 263 ||
    /transaction numbers are only allowed on a replica set|transactions are not supported/i.test(
      error?.message || ''
    )
  );
}

/**
 * Delete a project and all of its tasks.
 *
 * Preferred path: one MongoDB transaction, so both deletes commit together.
 * MongoDB Atlas replica sets support this. A standalone MongoDB server (for
 * example a local development instance) does not, so the fallback removes the
 * tasks first and then the project. That order prevents orphaned tasks if the
 * second delete fails; the trade-off is documented in docs/ARCHITECTURE.md.
 */
async function removeProjectAndTasks(projectId, ownerId) {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await Task.deleteMany({ project: projectId, owner: ownerId }).session(session);
      const deleted = await Project.findOneAndDelete({ _id: projectId, owner: ownerId }).session(session);
      if (!deleted) throw new ApiError(404, 'Project not found.');
    });
    return { usedTransaction: true };
  } catch (error) {
    if (!isTransactionUnsupported(error)) throw error;

    await Task.deleteMany({ project: projectId, owner: ownerId });
    const deleted = await Project.findOneAndDelete({ _id: projectId, owner: ownerId });
    if (!deleted) throw new ApiError(404, 'Project not found.');
    return { usedTransaction: false };
  } finally {
    await session.endSession();
  }
}

export const listProjects = asyncHandler(async (req, res) => {
  const { search, status, sort = 'newest' } = req.query;
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 9 });

  const filter = { owner: req.user._id };
  if (search) filter.name = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
  if (status) filter.status = status;

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .sort(PROJECT_SORTS[sort] || PROJECT_SORTS.newest)
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  const data = await addProjectStats(projects, req.user._id);

  res.status(200).json({
    success: true,
    data,
    pagination: buildPagination(total, page, limit),
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const { name, description, status, startDate, dueDate } = req.body;

  const project = await Project.create({
    name,
    description: description || '',
    status,
    startDate: startDate ? new Date(startDate) : new Date(),
    dueDate: new Date(dueDate),
    owner: req.user._id,
  });

  const [data] = await withStats(project);
  res.status(201).json({ success: true, message: 'Project created successfully.', data });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!project) throw new ApiError(404, 'Project not found.');

  const [data] = await addProjectStats([project], req.user._id);
  res.status(200).json({ success: true, data });
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) throw new ApiError(404, 'Project not found.');

  const { name, description, status, startDate, dueDate } = req.body;

  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description || '';
  if (status !== undefined) project.status = status;
  if (startDate !== undefined) project.startDate = new Date(startDate);
  if (dueDate !== undefined) project.dueDate = new Date(dueDate);

  await project.save();

  const [data] = await withStats(project);
  res.status(200).json({ success: true, message: 'Project updated successfully.', data });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!project) throw new ApiError(404, 'Project not found.');

  const taskCount = await Task.countDocuments({ project: project._id, owner: req.user._id });
  const { usedTransaction } = await removeProjectAndTasks(project._id, req.user._id);

  res.status(200).json({
    success: true,
    message: 'Project and its tasks were deleted.',
    data: { deletedProjectId: String(project._id), deletedTasks: taskCount, usedTransaction },
  });
});
