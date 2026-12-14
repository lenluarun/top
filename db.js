const mongoose = require('mongoose')

function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/products'
  return mongoose.connect(uri)
}

module.exports = { connectDB }
