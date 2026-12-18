import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  buildPagination,
  escapeRegex,
  parsePagination,
  toObjectId,
} from '../utils/queryHelpers.js';

const TASK_SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  due_date_asc: { dueDate: 1, _id: 1 },
  due_date_desc: { dueDate: -1, _id: -1 },
  priority: { priorityWeight: -1, dueDate: 1, _id: 1 },
  title: { title: 1, _id: 1 },
};

const PRIORITY_WEIGHTS = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function populatedTask(id) {
  return Task.findById(id)
    .populate('project', 'name status')
    .populate('assignedTo', 'name email');
}

async function assertOwnedProject(projectId, ownerId) {
  const project = await Project.exists({ _id: projectId, owner: ownerId });
  if (!project) throw new ApiError(404, 'Project not found.');
}

function assertAssigneeAllowed(assignedTo, ownerId) {
  // TaskFlow is a single-owner workspace. A task can be assigned to its owner
  // or left unassigned; assigning to another user is intentionally rejected.
  if (assignedTo && String(assignedTo) !== String(ownerId)) {
    throw new ApiError(400, 'Tasks can only be assigned to the workspace owner or left unassigned.');
  }
}

function buildTaskMatch(req) {
  const filter = { owner: toObjectId(req.user._id) };

  if (req.query.search) {
    filter.title = { $regex: escapeRegex(String(req.query.search).trim()), $options: 'i' };
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.project) filter.project = toObjectId(req.query.project);

  const now = new Date();
  const deadline = req.query.deadline;

  if (deadline === 'overdue') {
    if (!filter.status) filter.status = { $ne: 'Completed' };
    filter.dueDate = { $lt: now };
  } else if (deadline === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    filter.dueDate = { $gte: start, $lt: end };
  } else if (deadline === 'week') {
    const end = new Date(now);
    end.setDate(end.getDate() + 7);
    filter.dueDate = { $gte: now, $lte: end };
  } else if (deadline === 'upcoming') {
    filter.dueDate = { $gte: now };
  }

  return filter;
}

/**
 * List tasks with server-side search, filters, sorting and pagination.
 * An aggregation pipeline is used so priority can be sorted in its logical
 * order (Low < Medium < High < Critical) instead of alphabetical order.
 */
export const listTasks = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 8, maxLimit: 50 });
  const match = buildTaskMatch(req);
  const sort = TASK_SORTS[req.query.sort] || TASK_SORTS.newest;

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        priorityWeight: {
          $switch: {
            branches: Object.entries(PRIORITY_WEIGHTS).map(([name, weight]) => ({
              case: { $eq: ['$priority', name] },
              then: weight,
            })),
            default: 0,
          },
        },
      },
    },
    { $sort: sort },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'projects',
              localField: 'project',
              foreignField: '_id',
              as: 'project',
            },
          },
          { $unwind: { path: '$project', preserveNullAndEmptyArrays: true } },
          {
            $lookup: {
              from: 'users',
              localField: 'assignedTo',
              foreignField: '_id',
              as: 'assignedTo',
            },
          },
          { $unwind: { path: '$assignedTo', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              title: 1,
              description: 1,
              owner: 1,
              priority: 1,
              status: 1,
              startDate: 1,
              dueDate: 1,
              completedAt: 1,
              createdAt: 1,
              updatedAt: 1,
              project: {
                _id: '$project._id',
                name: '$project.name',
                status: '$project.status',
              },
              assignedTo: {
                $cond: [
                  { $ifNull: ['$assignedTo._id', null] },
                  {
                    _id: '$assignedTo._id',
                    name: '$assignedTo.name',
                    email: '$assignedTo.email',
                  },
                  null,
                ],
              },
            },
          },
        ],
        meta: [{ $count: 'count' }],
      },
    },
  ];

  const [result] = await Task.aggregate(pipeline);
  const data = result?.items || [];
  const total = result?.meta?.[0]?.count || 0;

  res.status(200).json({
    success: true,
    data,
    pagination: buildPagination(total, page, limit),
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const { title, description, project, assignedTo, priority, status, startDate, dueDate } = req.body;

  await assertOwnedProject(project, req.user._id);
  assertAssigneeAllowed(assignedTo, req.user._id);

  const task = await Task.create({
    title,
    description: description || '',
    project,
    owner: req.user._id,
    assignedTo: assignedTo || null,
    priority,
    status,
    startDate: startDate ? new Date(startDate) : new Date(),
    dueDate: new Date(dueDate),
    completedAt: status === 'Completed' ? new Date() : null,
  });

  const data = await populatedTask(task._id);
  res.status(201).json({ success: true, message: 'Task created successfully.', data });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await populatedTask(req.params.id).where({ owner: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found.');

  res.status(200).json({ success: true, data: task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found.');

  const { title, description, project, assignedTo, priority, status, startDate, dueDate } = req.body;
  const previousStatus = task.status;

  if (project !== undefined && String(project) !== String(task.project)) {
    await assertOwnedProject(project, req.user._id);
    task.project = project;
  }

  if (assignedTo !== undefined) {
    assertAssigneeAllowed(assignedTo, req.user._id);
    task.assignedTo = assignedTo || null;
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description || '';
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (startDate !== undefined) task.startDate = new Date(startDate);
  if (dueDate !== undefined) task.dueDate = new Date(dueDate);

  if (task.status === 'Completed') {
    if (previousStatus !== 'Completed' || !task.completedAt) {
      task.completedAt = task.completedAt || new Date();
    }
  } else {
    task.completedAt = null;
  }

  await task.save();

  const data = await populatedTask(task._id);
  res.status(200).json({ success: true, message: 'Task updated successfully.', data });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found.');

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully.',
    data: { deletedTaskId: String(task._id) },
  });
});
