const express = require('express')
const { connectDB } = require('./db')
const itemRoutes = require('./routes/itemRoutes')

const app = express()
const PORT = 3000

app.use(express.json())
app.use('/', itemRoutes)
app.get('/', (req, res) => {
  res.json({ message: 'Server is running!' })
})

if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => console.log('Server running on http://localhost:' + PORT))
  }).catch(error => {
    console.error('Could not connect to MongoDB:', error.message)
    process.exitCode = 1
  })
}

module.exports = app
