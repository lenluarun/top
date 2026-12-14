const express = require('express')
const Item = require('../models/item')

const router = express.Router()
const writableFields = ['name', 'category', 'brand', 'price', 'rating', 'inStock']
const sortFields = ['price', 'rating', 'createdAt']

function handle(handler) {
  return async (req, res) => {
    try {
      await handler(req, res)
    } catch (error) {
      if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: error.message })
      }
      res.status(500).json({ message: 'Internal server error' })
    }
  }
}

function itemFields(body) {
  return Object.fromEntries(
    writableFields.filter(field => Object.hasOwn(body, field))
      .map(field => [field, body[field]])
  )
}

function missingItem(res) {
  return res.status(404).json({ message: 'Item not found' })
}

router.param('id', (req, res, next, id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) return missingItem(res)
  next()
})

router.post('/items', handle(async (req, res) => {
  const item = await Item.create(itemFields(req.body || {}))
  res.status(201).json(item)
}))

router.get('/items', handle(async (req, res) => {
  const {
    search, category, brand, minPrice, maxPrice, inStock,
    sortBy = 'createdAt', order = 'desc', page: pageValue = '1', limit: limitValue = '10'
  } = req.query

  const queryValues = [search, category, brand, minPrice, maxPrice, inStock, sortBy, order, pageValue, limitValue]
  if (queryValues.some(value => value !== undefined && typeof value !== 'string')) {
    return res.status(400).json({ message: 'Query parameters must be single values' })
  }

  const page = Number(pageValue)
  const limit = Number(limitValue)
  const skip = (page - 1) * limit
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(skip)) {
    return res.status(400).json({ message: 'page and limit must be positive integers within range' })
  }
  if (!sortFields.includes(sortBy) || !['asc', 'desc'].includes(order)) {
    return res.status(400).json({ message: 'Invalid sort field or order' })
  }
  if (inStock !== undefined && !['true', 'false'].includes(inStock)) {
    return res.status(400).json({ message: 'inStock must be true or false' })
  }

  const filter = {}
  if (search) {
    const literalSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.name = new RegExp(literalSearch, 'i')
  }
  if (category !== undefined) filter.category = category
  if (brand !== undefined) filter.brand = brand
  if (inStock !== undefined) filter.inStock = inStock === 'true'

  for (const [operator, value] of [['$gte', minPrice], ['$lte', maxPrice]]) {
    if (value === undefined) continue
    const price = Number(value)
    if (value.trim() === '' || !Number.isFinite(price)) {
      return res.status(400).json({ message: 'Price bounds must be finite numbers' })
    }
    filter.price ??= {}
    filter.price[operator] = price
  }

  const direction = order === 'asc' ? 1 : -1
  const [total, items] = await Promise.all([
    Item.countDocuments(filter),
    Item.find(filter).sort({ [sortBy]: direction, _id: direction }).skip(skip).limit(limit)
  ])
  res.json({ total, page, pages: Math.ceil(total / limit), items })
}))

router.get('/items/:id', handle(async (req, res) => {
  const item = await Item.findById(req.params.id)
  if (!item) return missingItem(res)
  res.json(item)
}))

router.put('/items/:id', handle(async (req, res) => {
  const updates = itemFields(req.body || {})
  const item = await Item.findByIdAndUpdate(req.params.id, { $set: updates }, {
    new: true,
    runValidators: true
  })
  if (!item) return missingItem(res)
  res.json(item)
}))

router.delete('/items/:id', handle(async (req, res) => {
  const item = await Item.findByIdAndDelete(req.params.id)
  if (!item) return missingItem(res)
  res.json({ message: 'Item deleted successfully' })
}))

module.exports = router
