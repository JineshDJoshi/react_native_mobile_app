import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { v4 as uuidv4 } from 'uuid';
import { TodoItem, CreateTodoPayload, UpdateTodoPayload, TodosState, TodoFilter } from '@/types/todo';
import { SyncEngine } from '@/services/sync/SyncEngine';

const initialState: TodosState = {
  items: [],
  isLoading: false,
  error: null,
  filter: {
    status: 'all',
    priority: 'all',
    tags: [],
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  },
  selectedTodo: null,
  lastSync: null,
};

// Async thunks
export const syncTodos = createAsyncThunk(
  'todos/syncTodos',
  async (_, { dispatch, getState }) => {
    try {
      const syncEngine = new SyncEngine();
      await syncEngine.syncTodos();
      return new Date().toISOString();
    } catch (error: any) {
      throw new Error(error.message || 'Failed to sync todos');
    }
  }
);

export const createTodo = createAsyncThunk(
  'todos/createTodo',
  async (payload: CreateTodoPayload, { dispatch }) => {
    const newTodo: TodoItem = {
      id: uuidv4(),
      title: payload.title,
      description: payload.description,
      priority: payload.priority || 'medium',
      dueDate: payload.dueDate,
      tags: payload.tags || [],
      subtasks: payload.subtasks || [],
      attachments: payload.attachments || [],
      createdAt: new Date(),
      updatedAt: new Date(),
      completed: false,
      location: payload.location,
      reminders: payload.reminders || [],
    };

    // Add to offline queue for sync
    dispatch(addToOfflineQueue({
      action: 'CREATE',
      data: newTodo,
      timestamp: new Date().toISOString(),
    }));

    return newTodo;
  }
);

export const updateTodo = createAsyncThunk(
  'todos/updateTodo',
  async ({ id, updates }: { id: string; updates: UpdateTodoPayload }, { dispatch, getState }) => {
    const state = getState() as { todos: TodosState };
    const existingTodo = state.todos.items.find(todo => todo.id === id);
    
    if (!existingTodo) {
      throw new Error('Todo not found');
    }

    const updatedTodo: TodoItem = {
      ...existingTodo,
      ...updates,
      updatedAt: new Date(),
    };

    // Add to offline queue for sync
    dispatch(addToOfflineQueue({
      action: 'UPDATE',
      data: updatedTodo,
      timestamp: new Date().toISOString(),
    }));

    return updatedTodo;
  }
);

export const deleteTodo = createAsyncThunk(
  'todos/deleteTodo',
  async (id: string, { dispatch, getState }) => {
    const state = getState() as { todos: TodosState };
    const todo = state.todos.items.find(todo => todo.id === id);
    
    if (!todo) {
      throw new Error('Todo not found');
    }

    // Add to offline queue for sync
    dispatch(addToOfflineQueue({
      action: 'DELETE',
      data: { id },
      timestamp: new Date().toISOString(),
    }));

    return id;
  }
);

export const toggleTodoComplete = createAsyncThunk(
  'todos/toggleTodoComplete',
  async (id: string, { dispatch, getState }) => {
    const state = getState() as { todos: TodosState };
    const todo = state.todos.items.find(todo => todo.id === id);
    
    if (!todo) {
      throw new Error('Todo not found');
    }

    const updatedTodo: TodoItem = {
      ...todo,
      completed: !todo.completed,
      completedAt: !todo.completed ? new Date() : undefined,
      updatedAt: new Date(),
    };

    // Add to offline queue for sync
    dispatch(addToOfflineQueue({
      action: 'UPDATE',
      data: updatedTodo,
      timestamp: new Date().toISOString(),
    }));

    return updatedTodo;
  }
);

export const reorderTodos = createAsyncThunk(
  'todos/reorderTodos',
  async ({ fromIndex, toIndex }: { fromIndex: number; toIndex: number }, { getState }) => {
    const state = getState() as { todos: TodosState };
    const todos = [...state.todos.items];
    const [movedTodo] = todos.splice(fromIndex, 1);
    todos.splice(toIndex, 0, movedTodo);
    return todos;
  }
);

const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {
    setFilter: (state, action: PayloadAction<Partial<TodoFilter>>) => {
      state.filter = { ...state.filter, ...action.payload };
    },
    clearFilter: (state) => {
      state.filter = {
        status: 'all',
        priority: 'all',
        tags: [],
        search: '',
        sortBy: 'createdAt',
        sortOrder: 'desc',
      };
    },
    selectTodo: (state, action: PayloadAction<string | null>) => {
      state.selectedTodo = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    addToOfflineQueue: (state, action: PayloadAction<any>) => {
      // This would typically be handled by offline middleware
      console.log('Adding to offline queue:', action.payload);
    },
    setTodos: (state, action: PayloadAction<TodoItem[]>) => {
      state.items = action.payload;
    },
    optimisticUpdate: (state, action: PayloadAction<TodoItem>) => {
      const index = state.items.findIndex(todo => todo.id === action.payload.id);
      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    // Sync Todos
    builder
      .addCase(syncTodos.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(syncTodos.fulfilled, (state, action) => {
        state.isLoading = false;
        state.lastSync = action.payload;
      })
      .addCase(syncTodos.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Sync failed';
      });

    // Create Todo
    builder
      .addCase(createTodo.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createTodo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items.unshift(action.payload);
      })
      .addCase(createTodo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to create todo';
      });

    // Update Todo
    builder
      .addCase(updateTodo.fulfilled, (state, action) => {
        const index = state.items.findIndex(todo => todo.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateTodo.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to update todo';
      });

    // Delete Todo
    builder
      .addCase(deleteTodo.fulfilled, (state, action) => {
        state.items = state.items.filter(todo => todo.id !== action.payload);
        if (state.selectedTodo === action.payload) {
          state.selectedTodo = null;
        }
      })
      .addCase(deleteTodo.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to delete todo';
      });

    // Toggle Complete
    builder
      .addCase(toggleTodoComplete.fulfilled, (state, action) => {
        const index = state.items.findIndex(todo => todo.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      });

    // Reorder Todos
    builder
      .addCase(reorderTodos.fulfilled, (state, action) => {
        state.items = action.payload;
      });
  },
});

export const {
  setFilter,
  clearFilter,
  selectTodo,
  clearError,
  addToOfflineQueue,
  setTodos,
  optimisticUpdate,
} = todosSlice.actions;

export default todosSlice.reducer;