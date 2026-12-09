export function present(doc) {
  if (!doc) return null
  const value = typeof doc.toObject === 'function' ? doc.toObject({ versionKey: false }) : { ...doc }
  value.id = String(value._id)
  delete value._id
  return value
}

export function stripId(body = {}) {
  const { id, _id, ...rest } = body
  return { id: id || _id || '', rest }
}
