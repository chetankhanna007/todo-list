const db = require('../db');

// Create a new Todo
exports.createTodo = async (req, res) => {
  const { title, description, priority, category, due_date } = req.body;
  const userId = req.user.id; // From JWT auth middleware

  if (!title) {
    return res.status(400).json({ message: 'Title is required.' });
  }

  try {
    const insertQuery = `
      INSERT INTO todos (user_id, title, description, priority, category, due_date) 
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const result = await db.query(insertQuery, [
      userId,
      title,
      description || '',
      priority || 'medium',
      category || 'General',
      due_date || null
    ]);

    // Retrieve and return the newly created todo
    const selectQuery = 'SELECT * FROM todos WHERE id = ?';
    const todos = await db.query(selectQuery, [result.insertId]);

    res.status(201).json(todos[0]);
  } catch (error) {
    console.error('Create todo error:', error);
    res.status(500).json({ message: 'Server error while creating todo.' });
  }
};

// Get all Todos for the logged-in user (with Search, Filter, and Sort)
exports.getTodos = async (req, res) => {
  const userId = req.user.id;
  const { search, priority, category, is_completed, sort_by } = req.query;

  try {
    // Dynamic Query Building
    let queryText = 'SELECT * FROM todos WHERE user_id = ?';
    const queryParams = [userId];

    // Search filter (MySQL LIKE is case-insensitive by default in standard setups)
    if (search) {
      queryText += ' AND (title LIKE ? OR description LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    // Priority filter
    if (priority) {
      queryText += ' AND priority = ?';
      queryParams.push(priority);
    }

    // Category filter
    if (category) {
      queryText += ' AND category = ?';
      queryParams.push(category);
    }

    // Completion filter
    if (is_completed !== undefined && is_completed !== '') {
      const completedBool = is_completed === 'true' ? 1 : 0;
      queryText += ' AND is_completed = ?';
      queryParams.push(completedBool);
    }

    // Sorting logic
    if (sort_by === 'due_date_asc') {
      // In MySQL, "due_date IS NULL" returns 1 for null and 0 for non-null. 
      // Sorting ASC puts non-nulls (0) first, achieving a clean "NULLS LAST" effect.
      queryText += ' ORDER BY due_date IS NULL ASC, due_date ASC, created_at DESC';
    } else if (sort_by === 'due_date_desc') {
      queryText += ' ORDER BY due_date IS NULL ASC, due_date DESC, created_at DESC';
    } else if (sort_by === 'priority_high') {
      queryText += ` ORDER BY 
        CASE 
          WHEN priority = 'high' THEN 1 
          WHEN priority = 'medium' THEN 2 
          WHEN priority = 'low' THEN 3 
          ELSE 4 
        END ASC, created_at DESC`;
    } else {
      // Default: Newest first
      queryText += ' ORDER BY created_at DESC';
    }

    const todos = await db.query(queryText, queryParams);
    
    // Map is_completed to boolean (MySQL stores booleans as 0 or 1)
    const formattedTodos = todos.map(todo => ({
      ...todo,
      is_completed: todo.is_completed === 1 || todo.is_completed === true
    }));

    res.json(formattedTodos);
  } catch (error) {
    console.error('Get todos error:', error);
    res.status(500).json({ message: 'Server error while fetching todos.' });
  }
};

// Update an existing Todo
exports.updateTodo = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const { title, description, priority, category, due_date, is_completed } = req.body;

  try {
    // Check if the todo exists and belongs to the user
    const checkQuery = 'SELECT id FROM todos WHERE id = ? AND user_id = ?';
    const checkResult = await db.query(checkQuery, [id, userId]);

    if (checkResult.length === 0) {
      return res.status(404).json({ message: 'Todo not found or unauthorized.' });
    }

    const updateQuery = `
      UPDATE todos 
      SET title = ?, 
          description = ?, 
          priority = ?, 
          category = ?, 
          due_date = ?, 
          is_completed = ?
      WHERE id = ? AND user_id = ?
    `;
    
    // Convert boolean to 0/1 for MySQL
    const isCompletedInt = is_completed ? 1 : 0;

    await db.query(updateQuery, [
      title,
      description,
      priority,
      category,
      due_date || null,
      isCompletedInt,
      id,
      userId
    ]);

    // Fetch the updated todo to return it
    const selectQuery = 'SELECT * FROM todos WHERE id = ?';
    const todos = await db.query(selectQuery, [id]);
    
    const updatedTodo = {
      ...todos[0],
      is_completed: todos[0].is_completed === 1 || todos[0].is_completed === true
    };

    res.json(updatedTodo);
  } catch (error) {
    console.error('Update todo error:', error);
    res.status(500).json({ message: 'Server error while updating todo.' });
  }
};

// Delete a Todo
exports.deleteTodo = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const deleteQuery = 'DELETE FROM todos WHERE id = ? AND user_id = ?';
    const result = await db.query(deleteQuery, [id, userId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Todo not found or unauthorized.' });
    }

    res.json({ message: 'Todo deleted successfully.', id: Number(id) });
  } catch (error) {
    console.error('Delete todo error:', error);
    res.status(500).json({ message: 'Server error while deleting todo.' });
  }
};

// Get Dashboard Aggregation Metrics (Highly impressive SQL analytics queries)
exports.getStats = async (req, res) => {
  const userId = req.user.id;

  try {
    // 1. Overall Completion Rates (uses conditional SUM to compile stats in a single pass)
    const generalStatsQuery = `
      SELECT 
        COUNT(*) as total_count,
        COALESCE(SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END), 0) as completed_count,
        COALESCE(SUM(CASE WHEN is_completed = 0 THEN 1 ELSE 0 END), 0) as pending_count
      FROM todos 
      WHERE user_id = ?
    `;
    const generalStats = await db.query(generalStatsQuery, [userId]);

    // 2. Count by priority level (demonstrates GROUP BY)
    const priorityStatsQuery = `
      SELECT priority, COUNT(*) as count 
      FROM todos 
      WHERE user_id = ?
      GROUP BY priority
    `;
    const priorityStats = await db.query(priorityStatsQuery, [userId]);

    // 3. Count by category (demonstrates GROUP BY)
    const categoryStatsQuery = `
      SELECT category, COUNT(*) as count 
      FROM todos 
      WHERE user_id = ?
      GROUP BY category
    `;
    const categoryStats = await db.query(categoryStatsQuery, [userId]);

    const statsSummary = generalStats[0] || { total_count: 0, completed_count: 0, pending_count: 0 };

    res.json({
      summary: {
        total_count: Number(statsSummary.total_count),
        completed_count: Number(statsSummary.completed_count),
        pending_count: Number(statsSummary.pending_count)
      },
      priorityBreakdown: priorityStats.map(p => ({ ...p, count: Number(p.count) })),
      categoryBreakdown: categoryStats.map(c => ({ ...c, count: Number(c.count) }))
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error while fetching stats.' });
  }
};
