import { Schema, model, Document, Types } from 'mongoose';

export interface IApiTag extends Document {
  name: string;
  workspace: Types.ObjectId;
  createdAt: Date;
}

const ApiTagSchema = new Schema<IApiTag>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Enforce unique tags within each workspace to avoid duplicate definitions
ApiTagSchema.index({ name: 1, workspace: 1 }, { unique: true });

export default model<IApiTag>('ApiTag', ApiTagSchema);
