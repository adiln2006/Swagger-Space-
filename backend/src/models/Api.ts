import { Schema, model, Document, Types } from 'mongoose';

export interface IApi extends Document {
  name: string;
  description: string;
  version: string;
  status: 'Active' | 'Draft' | 'Deprecated';
  specification: string;
  specificationType: 'yaml' | 'json';
  tags: string[];
  workspace: Types.ObjectId;
  organization: Types.ObjectId;
  createdBy: Types.ObjectId;
  lastUpdatedBy: Types.ObjectId;
  endpointsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const ApiSchema = new Schema<IApi>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    version: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Draft', 'Deprecated'],
      default: 'Draft',
    },
    specification: {
      type: String,
      required: true,
    },
    specificationType: {
      type: String,
      enum: ['yaml', 'json'],
      required: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    organization: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    lastUpdatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    endpointsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Search indexing for text matching on API Name, Description, and Tags list
ApiSchema.index({ name: 'text', description: 'text', tags: 'text' });

export default model<IApi>('Api', ApiSchema);
