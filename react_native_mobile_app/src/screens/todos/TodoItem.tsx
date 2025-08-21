import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { format, isToday, isTomorrow, isPast } from 'date-fns';

import { TodoItem as TodoItemType } from '@/types';
import { useTheme } from '@/utils/theme/ThemeProvider';

interface Props {
  todo: TodoItemType;
  onPress: () => void;
  onToggleComplete: () => void;
  onDelete: () => void;
  onEdit?: () => void;
  style?: ViewStyle;
}

export const TodoItem: React.FC<Props> = ({
  todo,
  onPress,
  onToggleComplete,
  onDelete,
  onEdit,
  style,
}) => {
  const { theme } = useTheme();
  const completedProgress = useSharedValue(todo.completed ? 1 : 0);

  React.useEffect(() => {
    completedProgress.value = withSpring(todo.completed ? 1 : 0);
  }, [todo.completed, completedProgress]);

  const animatedCheckboxStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      completedProgress.value,
      [0, 1],
      [theme.colors.surface, theme.colors.primary]
    );

    return {
      backgroundColor,
      borderColor: theme.colors.primary,
    };
  });

  const animatedTextStyle = useAnimatedStyle(() => {
    return {
      opacity: withSpring(todo.completed ? 0.6 : 1),
      textDecorationLine: todo.completed ? 'line-through' : 'none',
    };
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return '#FF3B30';
      case 'high':
        return '#FF9500';
      case 'medium':
        return '#007AFF';
      case 'low':
        return '#34C759';
      default:
        return theme.colors.textSecondary;
    }
  };

  const formatDueDate = (dueDate: Date) => {
    if (isToday(dueDate)) {
      return 'Today';
    } else if (isTomorrow(dueDate)) {
      return 'Tomorrow';
    } else {
      return format(dueDate, 'MMM d');
    }
  };

  const getDueDateColor = (dueDate: Date) => {
    if (isPast(dueDate) && !isToday(dueDate)) {
      return '#FF3B30'; // Red for overdue
    } else if (isToday(dueDate)) {
      return '#FF9500'; // Orange for today
    } else {
      return theme.colors.textSecondary;
    }
  };

  const renderRightActions = () => (
    <View style={styles.rightActions}>
      {onEdit && (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: '#007AFF' }]}
          onPress={onEdit}
        >
          <Icon name="edit" size={20} color="white" />
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: '#FF3B30' }]}
        onPress={onDelete}
      >
        <Icon name="delete" size={20} color="white" />
      </TouchableOpacity>
    </View>
  );

  return (
    <Swipeable renderRightActions={renderRightActions}>
      <TouchableOpacity
        style={[
          styles.container,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
          style,
        ]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={styles.content}>
          {/* Checkbox */}
          <TouchableOpacity onPress={onToggleComplete} style={styles.checkboxContainer}>
            <Animated.View style={[styles.checkbox, animatedCheckboxStyle]}>
              {todo.completed && (
                <Icon name="check" size={16} color="white" />
              )}
            </Animated.View>
          </TouchableOpacity>

          {/* Content */}
          <View style={styles.textContainer}>
            <Animated.Text
              style={[
                styles.title,
                { color: theme.colors.text },
                animatedTextStyle,
              ]}
              numberOfLines={1}
            >
              {todo.title}
            </Animated.Text>

            {todo.description && (
              <Animated.Text
                style={[
                  styles.description,
                  { color: theme.colors.textSecondary },
                  animatedTextStyle,
                ]}
                numberOfLines={2}
              >
                {todo.description}
              </Animated.Text>
            )}

            {/* Tags */}
            {todo.tags.length > 0 && (
              <View style={styles.tagsContainer}>
                {todo.tags.slice(0, 3).map((tag, index) => (
                  <View
                    key={index}
                    style={[
                      styles.tag,
                      { backgroundColor: theme.colors.primary + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tagText,
                        { color: theme.colors.primary },
                      ]}
                    >
                      {tag}
                    </Text>
                  </View>
                ))}
                {todo.tags.length > 3 && (
                  <Text style={[styles.moreText, { color: theme.colors.textSecondary }]}>
                    +{todo.tags.length - 3}
                  </Text>
                )}
              </View>
            )}

            {/* Subtasks progress */}
            {todo.subtasks.length > 0 && (
              <View style={styles.subtaskProgress}>
                <Icon name="list" size={12} color={theme.colors.textSecondary} />
                <Text style={[styles.subtaskText, { color: theme.colors.textSecondary }]}>
                  {todo.subtasks.filter(st => st.completed).length}/{todo.subtasks.length}
                </Text>
              </View>
            )}
          </View>

          {/* Right side info */}
          <View style={styles.rightContainer}>
            {/* Priority indicator */}
            <View
              style={[
                styles.priorityIndicator,
                { backgroundColor: getPriorityColor(todo.priority) },
              ]}
            />

            {/* Due date */}
            {todo.dueDate && (
              <View style={styles.dueDateContainer}>
                <Icon
                  name="schedule"
                  size={12}
                  color={getDueDateColor(todo.dueDate)}
                />
                <Text
                  style={[
                    styles.dueDateText,
                    { color: getDueDateColor(todo.dueDate) },
                  ]}
                >
                  {formatDueDate(todo.dueDate)}
                </Text>
              </View>
            )}

            {/* Attachments indicator */}
            {todo.attachments.length > 0 && (
              <View style={styles.attachmentIndicator}>
                <Icon name="attach-file" size={12} color={theme.colors.textSecondary} />
                <Text style={[styles.attachmentText, { color: theme.colors.textSecondary }]}>
                  {todo.attachments.length}
                </Text>
              </View>
            )}

            {/* Reminders indicator */}
            {todo.reminders.length > 0 && (
              <Icon name="notifications" size={14} color={theme.colors.primary} />
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Swipeable>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
  },
  checkboxContainer: {
    marginRight: 12,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 20,
  },
  description: {
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 8,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: 8,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  moreText: {
    fontSize: 11,
    fontWeight: '500',
  },
  subtaskProgress: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subtaskText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  rightContainer: {
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  priorityIndicator: {
    width: 4,
    height: 20,
    borderRadius: 2,
    marginBottom: 8,
  },
  dueDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  dueDateText: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 2,
  },
  attachmentIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  attachmentText: {
    fontSize: 11,
    marginLeft: 2,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  actionButton: {
    width: 60,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});