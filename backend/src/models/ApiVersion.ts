import { Schema, model, Document, Types } from 'mongoose';

export interface IApiVersion extends Document {
  api: Types.ObjectId;
  version: string;
  changelog: string;
  specification: string;
  specificationType: 'yaml' | 'json';
  endpointsCount: number;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const ApiVersionSchema = new Schema<IApiVersion>(
  {
    api: {
      type: Schema.Types.ObjectId,
      ref: 'Api',
      required: true,
      index: true,
    },
    version: {
      type: String,
      required: true,
      trim: true,
    },
    changelog: {
      type: String,
      trim: true,
      default: 'Version update',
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
    endpointsCount: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Compound index to quickly fetch versions for an API by creation order
ApiVersionSchema.index({ api: 1, createdAt: -1 });

export default model<IApiVersion>('ApiVersion', ApiVersionSchema);
