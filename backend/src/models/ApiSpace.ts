import { Schema, model, Document, Types } from 'mongoose';

export interface IApiSpace extends Document {
  name: string;
  key: string;
  description: string;
  workspace: Types.ObjectId;
  color: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ApiSpaceSchema = new Schema<IApiSpace>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    key: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    color: {
      type: String,
      default: '#6366f1',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

ApiSpaceSchema.index({ workspace: 1, key: 1 }, { unique: true });

export default model<IApiSpace>('ApiSpace', ApiSpaceSchema);
