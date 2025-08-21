// Common Types
export interface GeoLocation {
    latitude: number;
    longitude: number;
    address?: string;
  }
  
  export interface Attachment {
    id: string;
    name: string;
    type: 'image' | 'document' | 'audio' | 'video';
    uri: string;
    size: number;
    mimeType: string;
    createdAt: Date;
  }
  
  export interface Reminder {
    id: string;
    date: Date;
    type: 'notification' | 'email' | 'sms';
    message: string;
    isActive: boolean;
  }
  
  // Auth Types
  export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    preferences: UserPreferences;
    createdAt: Date;
    updatedAt: Date;
  }
  
  export interface UserPreferences {
    theme: 'light' | 'dark' | 'system';
    language: string;
    timezone: string;
    notifications: {
      push: boolean;
      email: boolean;
      reminders: boolean;
    };
    biometric: {
      enabled: boolean;
      type?: 'fingerprint' | 'face' | 'iris';
    };
  }
  
  export interface LoginCredentials {
    email: string;
    password: string;
    rememberMe?: boolean;
  }
  
  export interface RegisterCredentials {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }
  
  export interface AuthResponse {
    user: User;
    token: string;
    refreshToken: string;
  }
  
  export interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    biometricEnabled: boolean;
    onboardingCompleted: boolean;
    lastLoginMethod: 'email' | 'biometric' | null;
  }
  
  // Todo Types
  export interface SubTask {
    id: string;
    title: string;
    completed: boolean;
    createdAt: Date;
  }
  
  export interface TodoItem {
    id: string;
    title: string;
    description?: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    dueDate?: Date;
    tags: string[];
    subtasks: SubTask[];
    attachments: Attachment[];
    createdAt: Date;
    updatedAt: Date;
    completed: boolean;
    completedAt?: Date;
    location?: GeoLocation;
    reminders: Reminder[];
  }
  
  export interface CreateTodoPayload {
    title: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    dueDate?: Date;
    tags?: string[];
    subtasks?: Omit<SubTask, 'id' | 'createdAt'>[];
    attachments?: Attachment[];
    location?: GeoLocation;
    reminders?: Reminder[];
  }
  
  export interface UpdateTodoPayload {
    title?: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    dueDate?: Date;
    tags?: string[];
    subtasks?: SubTask[];
    attachments?: Attachment[];
    completed?: boolean;
    location?: GeoLocation;
    reminders?: Reminder[];
  }
  
  export interface TodoFilter {
    status: 'all' | 'active' | 'completed';
    priority: 'all' | 'low' | 'medium' | 'high' | 'urgent';
    tags: string[];
    search: string;
    sortBy: 'createdAt' | 'updatedAt' | 'dueDate' | 'priority' | 'title';
    sortOrder: 'asc' | 'desc';
  }
  
  export interface TodosState {
    items: TodoItem[];
    isLoading: boolean;
    error: string | null;
    filter: TodoFilter;
    selectedTodo: string | null;
    lastSync: string | null;
  }
  
  // Notes Types
  export interface RichTextContent {
    type: 'doc';
    content: RichTextNode[];
  }
  
  export interface RichTextNode {
    type: string;
    attrs?: Record<string, any>;
    content?: RichTextNode[];
    text?: string;
    marks?: RichTextMark[];
  }
  
  export interface RichTextMark {
    type: string;
    attrs?: Record<string, any>;
  }
  
  export interface VoiceNote {
    id: string;
    uri: string;
    duration: number;
    transcription?: string;
    createdAt: Date;
  }
  
  export interface SketchData {
    id: string;
    paths: string[];
    dimensions: { width: number; height: number };
    createdAt: Date;
  }
  
  export interface Note {
    id: string;
    title: string;
    content: RichTextContent;
    type: 'text' | 'checklist' | 'sketch' | 'voice';
    tags: string[];
    attachments: Attachment[];
    isEncrypted: boolean;
    collaborators: string[];
    version: number;
    voiceNote?: VoiceNote;
    sketchData?: SketchData;
    createdAt: Date;
    updatedAt: Date;
    lastSyncAt?: Date;
  }
  
  export interface CreateNotePayload {
    title: string;
    content?: RichTextContent;
    type?: 'text' | 'checklist' | 'sketch' | 'voice';
    tags?: string[];
    isEncrypted?: boolean;
  }
  
  export interface UpdateNotePayload {
    title?: string;
    content?: RichTextContent;
    tags?: string[];
    attachments?: Attachment[];
    voiceNote?: VoiceNote;
    sketchData?: SketchData;
  }
  
  export interface NotesState {
    items: Note[];
    isLoading: boolean;
    error: string | null;
    selectedNote: string | null;
    searchQuery: string;
    filter: {
      type: 'all' | 'text' | 'checklist' | 'sketch' | 'voice';
      tags: string[];
      encrypted: 'all' | 'encrypted' | 'unencrypted';
    };
    lastSync: string | null;
  }
  
  // Settings Types
  export interface AppSettings {
    theme: 'light' | 'dark' | 'system';
    language: string;
    fontSize: 'small' | 'medium' | 'large';
    notifications: {
      enabled: boolean;
      sound: boolean;
      vibration: boolean;
      badge: boolean;
    };
    sync: {
      autoSync: boolean;
      syncInterval: number; // minutes
      wifiOnly: boolean;
    };
    security: {
      biometricEnabled: boolean;
      autoLockEnabled: boolean;
      autoLockTime: number; // minutes
      encryptionEnabled: boolean;
    };
    backup: {
      autoBackup: boolean;
      backupFrequency: 'daily' | 'weekly' | 'monthly';
      includeAttachments: boolean;
    };
  }
  
  export interface SettingsState {
    settings: AppSettings;
    isLoading: boolean;
    error: string | null;
  }
  
  // Sync Types
  export interface SyncAction {
    id: string;
    type: 'CREATE' | 'UPDATE' | 'DELETE';
    entity: 'todo' | 'note';
    data: any;
    timestamp: string;
    retryCount: number;
    synced: boolean;
  }
  
  export interface ConflictResolution {
    strategy: 'client_wins' | 'server_wins' | 'merge' | 'manual';
    resolvedAt: Date;
    resolvedBy: string;
  }
  
  export interface SyncState {
    isOnline: boolean;
    isSyncing: boolean;
    lastSync: string | null;
    pendingActions: SyncAction[];
    conflicts: any[];
    error: string | null;
  }
  
  // Navigation Types
  export type RootStackParamList = {
    Auth: undefined;
    Main: undefined;
    Onboarding: undefined;
  };
  
  export type AuthStackParamList = {
    Login: undefined;
    Register: undefined;
    ForgotPassword: undefined;
    BiometricSetup: undefined;
  };
  
  export type MainTabParamList = {
    Todos: undefined;
    Notes: undefined;
    Settings: undefined;
  };
  
  export type TodoStackParamList = {
    TodoList: undefined;
    TodoDetail: { todoId: string };
    TodoCreate: undefined;
    TodoEdit: { todoId: string };
  };
  
  export type NotesStackParamList = {
    NotesList: undefined;
    NoteDetail: { noteId: string };
    NoteCreate: undefined;
    NoteEdit: { noteId: string };
  };
  
  // API Types
  export interface ApiResponse<T> {
    data: T;
    message: string;
    success: boolean;
  }
  
  export interface ApiError {
    message: string;
    code: string;
    details?: any;
  }
  
  export interface PaginationParams {
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }
  
  export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  }
  
  // Theme Types
  export interface ThemeColors {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    error: string;
    warning: string;
    success: string;
    info: string;
  }
  
  export interface ThemeSpacing {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  }
  
  export interface ThemeTypography {
    h1: { fontSize: number; fontWeight: string; lineHeight: number };
    h2: { fontSize: number; fontWeight: string; lineHeight: number };
    h3: { fontSize: number; fontWeight: string; lineHeight: number };
    body1: { fontSize: number; fontWeight: string; lineHeight: number };
    body2: { fontSize: number; fontWeight: string; lineHeight: number };
    caption: { fontSize: number; fontWeight: string; lineHeight: number };
  }
  
  export interface Theme {
    colors: ThemeColors;
    spacing: ThemeSpacing;
    typography: ThemeTypography;
    borderRadius: number;
    shadows: {
      small: string;
      medium: string;
      large: string;
    };
  }
  
  // Utility Types
  export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
  };
  
  export type NonEmptyArray<T> = [T, ...T[]];
  
  export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
  
  export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
  
  // Component Props Types
  export interface BaseComponentProps {
    testID?: string;
    accessible?: boolean;
    accessibilityLabel?: string;
  }
  
  export interface LoadingProps extends BaseComponentProps {
    loading?: boolean;
    size?: 'small' | 'medium' | 'large';
    color?: string;
  }
  
  export interface ButtonProps extends BaseComponentProps {
    title: string;
    onPress: () => void;
    disabled?: boolean;
    loading?: boolean;
    variant?: 'primary' | 'secondary' | 'outline' | 'text';
    size?: 'small' | 'medium' | 'large';
    icon?: string;
  }