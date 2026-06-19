import mongoose, { Schema, Document } from 'mongoose'

export type UserRoleType = 'super_admin' | 'creator' | 'teacher'

export interface IUser extends Document {
  name: string
  email: string
  password: string
  role: UserRoleType
  avatar?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['super_admin', 'creator', 'teacher'],
      required: true,
      index: true,
    },
    avatar: { type: String },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
)

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema)
