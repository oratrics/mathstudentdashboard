import mongoose from 'mongoose'

const HEX24 = /^[a-f0-9]{24}$/i

export function isValidObjectId(id: unknown): id is string {
  return typeof id === 'string' && HEX24.test(id) && mongoose.isValidObjectId(id)
}
