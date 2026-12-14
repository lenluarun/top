const mongoose = require('mongoose')

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  inStock: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now, immutable: true }
})

module.exports = mongoose.model('Item', itemSchema)
