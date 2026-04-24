import connectDB from '@/lib/db'

class Skill {
  static async createTable() {
    const pool = await connectDB()
    await pool.query(`
      CREATE TABLE IF NOT EXISTS skills (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        category ENUM('Frontend', 'Backend', 'Database', 'DevOps', 'Mobile', 'Design', 'Tools', 'Other') DEFAULT 'Other',
        level INT NOT NULL,
        icon_name VARCHAR(50) NOT NULL,
        description VARCHAR(500) DEFAULT NULL,
        years_experience INT DEFAULT NULL,
        proficiency_level ENUM('Beginner', 'Intermediate', 'Advanced', 'Expert') DEFAULT 'Beginner',
        is_active BOOLEAN DEFAULT TRUE,
        is_featured BOOLEAN DEFAULT FALSE,
        order_index INT DEFAULT 0,
        tags JSON DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_name (name),
        INDEX idx_category_level (category, level),
        INDEX idx_active_order (is_active, order_index),
        INDEX idx_featured_level (is_featured, level),
        INDEX idx_tags (tags(255))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)
  }

  static async create(skillData) {
    const pool = await connectDB()
    const {
      name,
      category = 'Other',
      level,
      icon_name,
      description = null,
      years_experience = null,
      is_active = true,
      is_featured = false,
      order_index = 0,
      tags = []
    } = skillData

    // Auto-calculate proficiency level based on level
    let proficiency_level = 'Beginner'
    if (level >= 80) proficiency_level = 'Expert'
    else if (level >= 60) proficiency_level = 'Advanced'
    else if (level >= 40) proficiency_level = 'Intermediate'

    const [result] = await pool.query(
      `INSERT INTO skills (name, category, level, icon_name, description, years_experience, proficiency_level, is_active, is_featured, order_index, tags) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, category, level, icon_name, description, years_experience, proficiency_level, is_active, is_featured, order_index, JSON.stringify(tags)]
    )

    return this.findById(result.insertId)
  }

  static async findById(id) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM skills WHERE id = ?',
      [id]
    )
    const skill = rows[0] || null
    if (skill) {
      skill.tags = JSON.parse(skill.tags || '[]')
    }
    return skill
  }

  static async findByCategory(category, options = {}) {
    const pool = await connectDB()
    const { isActive = true, sortBy = 'order_index', limit = 20 } = options

    let orderBy = 'order_index ASC, level DESC'
    if (sortBy === 'level') orderBy = 'level DESC'
    else if (sortBy === 'name') orderBy = 'name ASC'

    const [rows] = await pool.query(
      `SELECT * FROM skills WHERE category = ? AND is_active = ? ORDER BY ${orderBy} LIMIT ?`,
      [category, isActive, limit]
    )
    return rows.map(skill => ({
      ...skill,
      tags: JSON.parse(skill.tags || '[]')
    }))
  }

  static async findFeatured(limit = 10) {
    const pool = await connectDB()
    const [rows] = await pool.query(
      'SELECT * FROM skills WHERE is_featured = TRUE AND is_active = TRUE ORDER BY level DESC, order_index ASC LIMIT ?',
      [limit]
    )
    return rows.map(skill => ({
      ...skill,
      tags: JSON.parse(skill.tags || '[]')
    }))
  }

  static async findByProficiency(level, options = {}) {
    const pool = await connectDB()
    const { limit = 20 } = options

    const [rows] = await pool.query(
      'SELECT * FROM skills WHERE proficiency_level = ? AND is_active = TRUE ORDER BY level DESC, order_index ASC LIMIT ?',
      [level, limit]
    )
    return rows.map(skill => ({
      ...skill,
      tags: JSON.parse(skill.tags || '[]')
    }))
  }

  static async searchSkills(query, options = {}) {
    const pool = await connectDB()
    const { limit = 20, category } = options

    let searchQuery = `
      SELECT * FROM skills 
      WHERE is_active = TRUE AND (name LIKE ? OR description LIKE ? OR JSON_CONTAINS(tags, ?))
    `
    const searchPattern = `%${query}%`
    const values = [searchPattern, searchPattern, JSON.stringify(query)]

    if (category) {
      searchQuery += ' AND category = ?'
      values.push(category)
    }

    searchQuery += ' ORDER BY level DESC, order_index ASC LIMIT ?'
    values.push(limit)

    const [rows] = await pool.query(searchQuery, values)
    return rows.map(skill => ({
      ...skill,
      tags: JSON.parse(skill.tags || '[]')
    }))
  }

  static async getStatistics() {
    const pool = await connectDB()
    const [rows] = await pool.query(
      `SELECT category, COUNT(*) as count, 
       AVG(level) as averageLevel, 
       MAX(level) as maxLevel, 
       MIN(level) as minLevel
       FROM skills 
       WHERE is_active = TRUE 
       GROUP BY category 
       ORDER BY count DESC`
    )
    return rows
  }

  static async update(id, updateData) {
    const pool = await connectDB()
    const { tags, level, ...data } = updateData

    // Auto-calculate proficiency level if level is being updated
    if (level !== undefined) {
      let proficiency_level = 'Beginner'
      if (level >= 80) proficiency_level = 'Expert'
      else if (level >= 60) proficiency_level = 'Advanced'
      else if (level >= 40) proficiency_level = 'Intermediate'
      data.proficiency_level = proficiency_level
    }

    let query = 'UPDATE skills SET '
    const values = []
    const updates = []

    for (const [key, value] of Object.entries(data)) {
      updates.push(`${key} = ?`)
      values.push(value)
    }

    if (tags) {
      updates.push('tags = ?')
      values.push(JSON.stringify(tags))
    }

    query += updates.join(', ') + ' WHERE id = ?'
    values.push(id)

    await pool.query(query, values)
    return this.findById(id)
  }

  static async delete(id) {
    const pool = await connectDB()
    await pool.query('DELETE FROM skills WHERE id = ?', [id])
  }

  static async toggleFeatured(id) {
    const pool = await connectDB()
    await pool.query('UPDATE skills SET is_featured = NOT is_featured WHERE id = ?', [id])
    return this.findById(id)
  }

  static async findAll(options = {}) {
    const pool = await connectDB()
    const { limit = 20, offset = 0, is_active = true } = options

    const [rows] = await pool.query(
      'SELECT * FROM skills WHERE is_active = ? ORDER BY order_index ASC, level DESC LIMIT ? OFFSET ?',
      [is_active, limit, offset]
    )
    return rows.map(skill => ({
      ...skill,
      tags: JSON.parse(skill.tags || '[]')
    }))
  }

  static async count(options = {}) {
    const pool = await connectDB()
    const { is_active = true, category } = options

    let query = 'SELECT COUNT(*) as count FROM skills'
    const values = []
    const conditions = []

    if (is_active !== undefined) {
      conditions.push('is_active = ?')
      values.push(is_active)
    }

    if (category) {
      conditions.push('category = ?')
      values.push(category)
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ')
    }

    const [rows] = await pool.query(query, values)
    return rows[0].count
  }
}

export default Skill
