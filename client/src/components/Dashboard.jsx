import React, { useState, useEffect } from 'react';
import { 
  LogOut, PlusCircle, CheckCircle2, ListTodo, Calendar, 
  Tag, AlertCircle, Trash2, Edit2, Search, SlidersHorizontal, Check
} from 'lucide-react';

export default function Dashboard({ username, onLogout }) {
  // Load tasks from localStorage on initial load
  const [todos, setTodos] = useState(() => {
    const saved = localStorage.getItem('todos');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved todos', e);
        return [];
      }
    }
    // Return sample tasks on first launch to make the app look complete and amazing!
    return [
      {
        id: 1,
        title: 'Review MERN Stack Interview Questions 📚',
        description: 'Read up on Node.js Event Loop, React Virtual DOM, and JWT authentication flow.',
        priority: 'high',
        category: 'Interview Prep',
        due_date: new Date().toISOString().split('T')[0],
        is_completed: false,
        created_at: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: 2,
        title: 'Deploy QuestFlow Project to Vercel 🚀',
        description: 'Publish the frontend build on Vercel so it is fully hosted for the interviewers.',
        priority: 'medium',
        category: 'Project',
        due_date: new Date().toISOString().split('T')[0],
        is_completed: false,
        created_at: new Date(Date.now() - 7200000).toISOString()
      },
      {
        id: 3,
        title: 'Design MySQL Database Schema 💾',
        description: 'Draft table schemas, primary keys, and foreign keys for a relational model.',
        priority: 'low',
        category: 'Database',
        due_date: null,
        is_completed: true,
        created_at: new Date(Date.now() - 86400000).toISOString()
      }
    ];
  });

  // Save todos to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('todos', JSON.stringify(todos));
  }, [todos]);

  // Filters State
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('');

  // Form State (For Create / Edit)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [category, setCategory] = useState('General');
  const [dueDate, setDueDate] = useState('');
  const [editingId, setEditingId] = useState(null);

  // UI State
  const [error, setError] = useState('');

  // Handle Create or Update Todo submission
  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }

    const todoData = {
      title: title.trim(),
      description: description.trim(),
      priority,
      category: category.trim() || 'General',
      due_date: dueDate || null
    };

    if (editingId) {
      // Update existing todo
      setTodos(prevTodos => 
        prevTodos.map(todo => 
          todo.id === editingId 
            ? { ...todo, ...todoData } 
            : todo
        )
      );
      setEditingId(null);
    } else {
      // Create new todo
      const newTodo = {
        id: Date.now(),
        ...todoData,
        is_completed: false,
        created_at: new Date().toISOString()
      };
      setTodos(prevTodos => [newTodo, ...prevTodos]);
    }

    // Reset Form fields
    setTitle('');
    setDescription('');
    setPriority('medium');
    setCategory('General');
    setDueDate('');
  };

  // Toggle Todo completion status
  const handleToggleComplete = (id) => {
    setTodos(prevTodos => 
      prevTodos.map(todo => 
        todo.id === id 
          ? { ...todo, is_completed: !todo.is_completed } 
          : todo
      )
    );
  };

  // Delete Todo
  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    setTodos(prevTodos => prevTodos.filter(todo => todo.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setTitle('');
      setDescription('');
      setPriority('medium');
      setCategory('General');
      setDueDate('');
    }
  };

  // Load Todo details into the form for editing
  const startEdit = (todo) => {
    setEditingId(todo.id);
    setTitle(todo.title);
    setDescription(todo.description || '');
    setPriority(todo.priority);
    setCategory(todo.category || 'General');
    setDueDate(todo.due_date || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setPriority('medium');
    setCategory('General');
    setDueDate('');
  };

  // Helper to check if a task is overdue
  const isOverdue = (todo) => {
    if (!todo.due_date || todo.is_completed) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(todo.due_date);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  // Format date nicely
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Compute Live Statistics in React memory (Fast & Offline)
  const totalCount = todos.length;
  const completedCount = todos.filter(t => t.is_completed).length;
  const pendingCount = totalCount - completedCount;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Extract unique categories for filter list
  const uniqueCategories = Array.from(
    new Set(todos.map(todo => todo.category).filter(Boolean))
  );

  // Perform Client-side Filtering and Sorting
  const filteredTodos = todos.filter(todo => {
    // Search matching
    const matchesSearch = search.trim() === '' || 
      todo.title.toLowerCase().includes(search.toLowerCase()) || 
      (todo.description && todo.description.toLowerCase().includes(search.toLowerCase()));

    // Priority matching
    const matchesPriority = priorityFilter === '' || todo.priority === priorityFilter;

    // Category matching
    const matchesCategory = categoryFilter === '' || todo.category === categoryFilter;

    // Status matching
    const matchesStatus = statusFilter === '' || 
      (statusFilter === 'true' ? todo.is_completed : !todo.is_completed);

    return matchesSearch && matchesPriority && matchesCategory && matchesStatus;
  }).sort((a, b) => {
    // Sort logic
    if (sortBy === 'due_date_asc') {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(a.due_date) - new Date(b.due_date);
    }
    if (sortBy === 'due_date_desc') {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(b.due_date) - new Date(a.due_date);
    }
    if (sortBy === 'priority_high') {
      const weights = { high: 1, medium: 2, low: 3 };
      return weights[a.priority] - weights[b.priority];
    }
    // Default: Sort by newest created
    return new Date(b.created_at) - new Date(a.created_at);
  });

  return (
    <div className="dashboard-wrapper">
      {/* Header */}
      <header className="dash-header">
        <div className="dash-logo">
          <ListTodo size={28} style={{ color: 'var(--primary)' }} />
          <h1>QuestFlow</h1>
        </div>
        <div className="user-profile">
          <span className="welcome-text">
            Welcome, <span className="welcome-name">{username}</span>
          </span>
          <button className="btn-logout" onClick={onLogout}>
            <LogOut size={16} /> Reset Name
          </button>
        </div>
      </header>

      {/* Stats Cards */}
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ color: 'var(--primary)' }}>
            <ListTodo size={22} />
          </div>
          <div className="stat-info">
            <h3>Total Tasks</h3>
            <span className="stat-val">{totalCount}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ color: 'var(--priority-low)' }}>
            <CheckCircle2 size={22} />
          </div>
          <div className="stat-info">
            <h3>Completed</h3>
            <span className="stat-val">{completedCount}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ color: 'var(--priority-medium)' }}>
            <AlertCircle size={22} />
          </div>
          <div className="stat-info">
            <h3>Pending</h3>
            <span className="stat-val">{pendingCount}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ 
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.1))',
            color: '#A5B4FC'
          }}>
            <span style={{ fontSize: '1.2rem', fontWeight: '800' }}>%</span>
          </div>
          <div className="stat-info">
            <h3>Completion Rate</h3>
            <span className="stat-val">{completionRate}%</span>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <main className="dash-content">
        
        {/* Left Side: Create / Edit Form */}
        <section className="form-panel">
          <h2 className="panel-title">
            {editingId ? <Edit2 size={18} /> : <PlusCircle size={18} />}
            {editingId ? 'Edit Task' : 'Create Task'}
          </h2>

          {error && (
            <div className="alert alert-danger" style={{ padding: '0.5rem 0.75rem', marginBottom: '1rem' }}>
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="task-title">Title *</label>
              <input
                id="task-title"
                type="text"
                className="form-input"
                placeholder="e.g. Study React Hooks"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-desc">Description</label>
              <textarea
                id="task-desc"
                className="form-input"
                style={{ resize: 'vertical', minHeight: '80px' }}
                placeholder="Write context about this task..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                className="form-input"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-category">Category</label>
              <input
                id="task-category"
                type="text"
                className="form-input"
                placeholder="e.g. Interview Prep, Home, Work"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                maxLength={50}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label" htmlFor="task-date">Due Date</label>
              <input
                id="task-date"
                type="date"
                className="form-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                {editingId ? 'Update Task' : 'Add Task'}
              </button>
              {editingId && (
                <button 
                  type="button" 
                  className="btn-logout" 
                  style={{ padding: '0.8rem 1.2rem', borderRadius: 'var(--radius-md)' }} 
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Right Side: Toolbar and Tasks List */}
        <section className="list-panel">
          
          {/* Toolbar (Filters/Search) */}
          <div className="toolbar">
            <div className="search-bar">
              <Search size={16} />
              <input
                type="text"
                className="search-input"
                placeholder="Search tasks by title or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="filters-row">
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="false">Pending</option>
                <option value="true">Completed</option>
              </select>

              <select
                className="filter-select"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>

              <select
                className="filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                {uniqueCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <select
                className="filter-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="">Sort: Default</option>
                <option value="due_date_asc">Due Date: Ascending</option>
                <option value="due_date_desc">Due Date: Descending</option>
                <option value="priority_high">Priority: High to Low</option>
              </select>
            </div>
          </div>

          {/* Tasks Container */}
          <div className="tasks-container">
            {filteredTodos.length > 0 ? (
              filteredTodos.map((todo) => {
                const overdue = isOverdue(todo);
                return (
                  <div 
                    key={todo.id} 
                    className={`task-card ${todo.is_completed ? 'completed' : ''}`}
                  >
                    {/* Completion Checkbox */}
                    <div className="checkbox-wrapper">
                      <div 
                        className={`custom-checkbox ${todo.is_completed ? 'checked' : ''}`}
                        onClick={() => handleToggleComplete(todo.id)}
                      >
                        {todo.is_completed && <Check size={14} />}
                      </div>
                    </div>

                    {/* Todo Details */}
                    <div className="task-content">
                      <div className="task-header-row">
                        <h3 className="task-title">{todo.title}</h3>
                        <div className="task-actions">
                          <button 
                            className="btn-icon" 
                            title="Edit task"
                            onClick={() => startEdit(todo)}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button 
                            className="btn-icon btn-icon-danger" 
                            title="Delete task"
                            onClick={() => handleDelete(todo.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      
                      {todo.description && (
                        <p className="task-desc">{todo.description}</p>
                      )}

                      <div className="task-badges">
                        <span className={`badge badge-priority-${todo.priority}`}>
                          {todo.priority}
                        </span>
                        
                        {todo.category && (
                          <span className="badge badge-category">
                            <Tag size={10} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
                            {todo.category}
                          </span>
                        )}

                        {todo.due_date && (
                          <span className={`badge badge-date ${overdue ? 'overdue' : ''}`}>
                            <Calendar size={10} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
                            {formatDate(todo.due_date)}
                            {overdue && ' (Overdue)'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="no-tasks">
                <SlidersHorizontal size={36} />
                <h3>No tasks found</h3>
                <p>Try resetting filters or add a new task to get started!</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
