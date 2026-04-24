import bcrypt from 'bcryptjs'
import connectDB from '@/lib/db'

class User {
  static async createTable() {
    const pool = await connectDB()
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(30) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        profile_image VARCHAR(500) DEFAULT NULL,
        role ENUM('user', 'admin') DEFAULT 'user',
        is_active BOOLEAN DEFAULT TRUE,
        last_login DATETIME DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_username (username),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)
  }

  static async create(userData) {
    const pool = await connectDB()
    const { username, password, email, profile_image = null, role = 'user' } = userData
    
    // Hash password
    const salt = await bcrypt.genSalt(12)
    const hashedPassword = await bcrypt.hash(password, salt)
    
    const [result] = await pool.query(
      `INSERT INTO users (username, password, email, profile_image, role) VALUES (?, ?, ?, ?, ?)`,
      [username, hashedPassword, email.toLowerCase(), profile_image, role]
    )
    
    return this.findById(result.insertId)
  }

  static async findById(id) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT id, username, email, profile_image, role, is_active, last_login, created_at, updated_at FROM users WHERE id = ?',
      [id]
    )
    return rows[0] || null
  }

  static async findByEmail(email) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email.toLowerCase()]
    )
    return rows[0] || null
  }

  static async findByUsername(username) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    )
    return rows[0] || null
  }

  static async findByEmailOrUsername(identifier) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [identifier.toLowerCase(), identifier]
    )
    return rows[0] || null
  }

  static async findByCredentials(email, password) {
    const user = await this.findByEmail(email)
    if (!user) return null
    
    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) return null
    
    // Remove password from returned user
    const { password: _, ...userWithoutPassword } = user
    return userWithoutPassword
  }

  static async comparePassword(email, password) {
    const user = await this.findByEmail(email)
    if (!user) return false
    
    return await bcrypt.compare(password, user.password)
  }

  static async updateLastLogin(id) {
    const pool = await connectDB()
    await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    )
  }

  static async update(id, updateData) {
    const pool = await connectDB()
    const { password, ...data } = updateData
    
    let query = 'UPDATE users SET '
    const values = []
    const updates = []
    
    for (const [key, value] of Object.entries(data)) {
      updates.push(`${key} = ?`)
      values.push(value)
    }
    
    if (password) {
      const salt = await bcrypt.genSalt(12)
      const hashedPassword = await bcrypt.hash(password, salt)
      updates.push('password = ?')
      values.push(hashedPassword)
    }
    
    query += updates.join(', ') + ' WHERE id = ?'
    values.push(id)
    
    await pool.query(query, values)
    return this.findById(id)
  }

  static async delete(id) {
    const pool = await connectDB()
    await pool.query('DELETE FROM users WHERE id = ?', [id])
  }

  static async findAll(options = {}) {
    const pool = await connectDB()
    const { limit = 10, offset = 0, role } = options
    
    let query = 'SELECT id, username, email, profile_image, role, is_active, last_login, created_at, updated_at FROM users'
    const values = []
    
    if (role) {
      query += ' WHERE role = ?'
      values.push(role)
    }
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
    values.push(limit, offset)
    
    const [rows] = await pool.query(query, values)
    return rows
  }

  static async count(options = {}) {
    const pool = await connectDB()
    const { role } = options
    
    let query = 'SELECT COUNT(*) as count FROM users'
    const values = []
    
    if (role) {
      query += ' WHERE role = ?'
      values.push(role)
    }
    
    const [rows] = await pool.query(query, values)
    return rows[0].count
  }
}

export default User
