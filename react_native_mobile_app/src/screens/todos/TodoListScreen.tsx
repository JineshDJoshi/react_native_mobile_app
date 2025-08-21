import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  Animated,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { RootState, AppDispatch } from '@/redux/store';
import { TodoStackParamList, TodoItem } from '@/types';
import { useTheme } from '@/utils/theme/ThemeProvider';
import { syncTodos, toggleTodoComplete, deleteTodo } from '@/redux/slices/todosSlice';

import { Header } from '@/components/common/Header';
import { SearchBar } from '@/components/common/SearchBar';
import { TodoItemComponent } from '@/components/todo/TodoItem';
import { TodoFilter } from '@/components/todo/TodoFilter';
import { FloatingActionButton } from '@/components/common/FloatingActionButton';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

type TodoListScreenNavigationProp = StackNavigationProp<
  TodoStackParamList,
  'TodoList'
>;

interface Props {
  navigation: TodoListScreenNavigationProp;
}

export const TodoListScreen: React.FC<Props> = ({ navigation }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [scrollY] = useState(new Animated.Value(0));

  const {
    items: todos,
    isLoading,
    error,
    filter,
    lastSync,
  } = useSelector((state: RootState) => state.todos);

  // Filter and sort todos based on current filter
  const filteredTodos = React.useMemo(() => {
    let filtered = [...todos];

    // Filter by status
    if (filter.status !== 'all') {
      filtered = filtered.filter(todo => 
        filter.status === 'completed' ? todo.completed : !todo.completed
      );
    }

    // Filter by priority
    if (filter.priority !== 'all') {
      filtered = filtered.filter(todo => todo.priority === filter.priority);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(todo =>
        todo.title.toLowerCase().includes(query) ||
        todo.description?.toLowerCase().includes(query) ||
        todo.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    // Filter by tags
    if (filter.tags.length > 0) {
      filtered = filtered.filter(todo =>
        filter.tags.some(tag => todo.tags.includes(tag))
      );
    }

    // Sort todos
    filtered.sort((a, b) => {
      const multiplier = filter.sortOrder === 'asc' ? 1 : -1;
      
      switch (filter.sortBy) {
        case 'title':
          return a.title.localeCompare(b.title) * multiplier;
        case 'priority':
          const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
          return (priorityOrder[a.priority] - priorityOrder[b.priority]) * multiplier;
        case 'dueDate':
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return (new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()) * multiplier;
        case 'createdAt':
        case 'updatedAt':
        default:
          return (new Date(a[filter.sortBy]).getTime() - new Date(b[filter.sortBy]).getTime()) * multiplier;
      }
    });

    return filtered;
  }, [todos, filter, searchQuery]);

  useFocusEffect(
    useCallback(() => {
      if (!lastSync || Date.now() - new Date(lastSync).getTime() > 300000) {
        handleRefresh();
      }
    }, [lastSync])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await dispatch(syncTodos()).unwrap();
    } catch (error) {
      console.error('Failed to sync todos:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleTodoPress = (todo: TodoItem) => {
    navigation.navigate('TodoDetail', { todoId: todo.id });
  };

  const handleToggleComplete = async (todoId: string) => {
    try {
      await dispatch(toggleTodoComplete(todoId)).unwrap();
    } catch (error) {
      Alert.alert('Error', 'Failed to update todo');
    }
  };

  const handleDeleteTodo = (todoId: string) => {
    Alert.alert(
      'Delete Todo',
      'Are you sure you want to delete this todo?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await dispatch(deleteTodo(todoId)).unwrap();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete todo');
            }
          },
        },
      ]
    );
  };

  const handleCreateTodo = () => {
    navigation.navigate('TodoCreate');
  };

  const renderTodoItem = ({ item, index }: { item: TodoItem; index: number }) => (
    <TodoItemComponent
      todo={item}
      onPress={() => handleTodoPress(item)}
      onToggleComplete={() => handleToggleComplete(item.id)}
      onDelete={() => handleDeleteTodo(item.id)}
      style={[
        styles.todoItem,
        { backgroundColor: theme.colors.surface }
      ]}
    />
  );

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search todos..."
        onFilterPress={() => setShowFilter(!showFilter)}
        style={styles.searchBar}
      />
      {showFilter && (
        <TodoFilter
          filter={filter}
          onFilterChange={() => {}}
          style={styles.filter}
        />
      )}
    </View>
  );

  const renderEmpty = () => (
    <EmptyState
      title="No todos found"
      description={searchQuery ? "Try adjusting your search or filters" : "Create your first todo to get started"}
      actionText="Create Todo"
      onAction={handleCreateTodo}
    />
  );

  if (isLoading && todos.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header title="Todos" />
        <LoadingSpinner />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header 
        title="Todos"
        rightIcon="sync"
        onRightPress={handleRefresh}
      />
      
      <Animated.FlatList
        data={filteredTodos}
        renderItem={renderTodoItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
      />

      <FloatingActionButton
        icon="add"
        onPress={handleCreateTodo}
        style={styles.fab}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  searchBar: {
    marginBottom: 8,
  },
  filter: {
    marginBottom: 8,
  },
  listContent: {
    paddingBottom: 100,
  },
  todoItem: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },
});