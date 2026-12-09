import mongoose from 'mongoose'

export async function connectDb() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    throw new Error('MONGO_URI is missing. Add it to .env in the project root.')
  }
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri)
}
