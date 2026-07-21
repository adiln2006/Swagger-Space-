import { Schema, model, Document, Types } from 'mongoose';

export interface IActivityLog extends Document {
  user?: Types.ObjectId;
  action: string;
  details: string;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false, // In case of system-level actions
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    details: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Only log the creation timestamp
  }
);

export default model<IActivityLog>('ActivityLog', ActivityLogSchema);
