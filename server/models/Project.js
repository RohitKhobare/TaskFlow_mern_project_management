import mongoose from 'mongoose';

export const PROJECT_STATUSES = ['Planning', 'In Progress', 'Completed', 'On Hold'];

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required.'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters long.'],
      maxlength: [100, 'Project name cannot be longer than 100 characters.'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot be longer than 2000 characters.'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project owner is required.'],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: `Status must be one of: ${PROJECT_STATUSES.join(', ')}.`,
      },
      default: 'Planning',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: [true, 'Project deadline is required.'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, returned) {
        delete returned.__v;
        return returned;
      },
    },
  }
);

// Keep date ranges valid even when a controller updates only one date.
projectSchema.pre('validate', function validateDateRange() {
  if (this.startDate && this.dueDate && this.dueDate < this.startDate) {
    this.invalidate('dueDate', 'Deadline must be on or after the start date.');
  }
});

projectSchema.index({ owner: 1, updatedAt: -1 });
projectSchema.index({ owner: 1, status: 1 });
projectSchema.index({ owner: 1, dueDate: 1 });

export default mongoose.model('Project', projectSchema);
