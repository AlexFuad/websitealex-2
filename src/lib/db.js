import mysql from 'mysql2/promise'

const MYSQL_HOST = process.env.MYSQL_HOST || 'localhost'
const MYSQL_USER = process.env.MYSQL_USER || 'root'
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || ''
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || 'alex_portfolio'
const MYSQL_PORT = process.env.MYSQL_PORT || 3306

// Global is used here to maintain a cached connection across hot reloads in development
let cached = global.mysql

if (!cached) {
  cached = global.mysql = { pool: null, promise: null }
}

async function connectDB() {
  if (cached.pool) {
    return cached.pool
  }

  if (!cached.promise) {
    const opts = {
      host: MYSQL_HOST,
      user: MYSQL_USER,
      password: MYSQL_PASSWORD,
      database: MYSQL_DATABASE,
      port: MYSQL_PORT,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    }

    cached.promise = mysql.createPool(opts)
      .then((pool) => {
        console.log('Connected to MySQL successfully')
        return pool
      })
      .catch((error) => {
        console.error('MySQL connection error:', error)
        throw error
      })
  }

  try {
    cached.pool = await cached.promise
  } catch (e) {
    cached.promise = null
    throw e
  }

  return cached.pool
}

// Graceful shutdown
process.on('SIGINT', async () => {
  if (cached.pool) {
    await cached.pool.end()
    console.log('MySQL connection closed through app termination')
  }
  process.exit(0)
})

export default connectDB
