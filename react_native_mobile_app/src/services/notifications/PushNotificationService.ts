import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import PushNotification, { Importance } from 'react-native-push-notification';
import { Platform, PermissionsAndroid, Alert } from 'react-native';

export interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  channelId?: string;
  priority?: 'default' | 'high' | 'max';
  sound?: string;
  vibrate?: boolean;
  largeIcon?: string;
  smallIcon?: string;
  color?: string;
  tag?: string;
  group?: string;
  ongoing?: boolean;
  autoCancel?: boolean;
  scheduleDate?: Date;
}

export class NotificationService {
  private static initialized = false;
  private static fcmToken: string | null = null;

  /**
   * Initialize the notification service
   */
  static async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      // Request permissions
      await this.requestPermissions();

      // Configure push notifications
      this.configurePushNotifications();

      // Initialize Firebase messaging
      await this.initializeFirebaseMessaging();

      // Setup message handlers
      this.setupMessageHandlers();

      this.initialized = true;
      console.log('Notification service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize notification service:', error);
      throw error;
    }
  }

  /**
   * Request notification permissions
   */
  static async requestPermissions(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
          return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
        return true; // Android < 13 doesn't need explicit permission
      } else {
        // iOS
        const authStatus = await messaging().requestPermission({
          sound: true,
          announcement: true,
          carPlay: true,
          criticalAlert: true,
        });

        return (
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL
        );
      }
    } catch (error) {
      console.error('Failed to request notification permissions:', error);
      return false;
    }
  }

  /**
   * Configure local push notifications
   */
  private static configurePushNotifications(): void {
    PushNotification.configure({
      onRegister: (token) => {
        console.log('Local notification token:', token);
      },

      onNotification: (notification) => {
        console.log('Local notification received:', notification);
        
        // Handle notification tap
        if (notification.userInteraction) {
          this.handleNotificationTap(notification);
        }

        // Required on iOS only for local notifications
        if (Platform.OS === 'ios') {
          notification.finish(PushNotification.FetchResult.NoData);
        }
      },

      onAction: (notification) => {
        console.log('Notification action received:', notification);
      },

      onRegistrationError: (err) => {
        console.error('Notification registration error:', err);
      },

      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      popInitialNotification: true,
      requestPermissions: Platform.OS === 'ios',
    });

    // Create notification channels for Android
    if (Platform.OS === 'android') {
      this.createNotificationChannels();
    }
  }

  /**
   * Create notification channels for Android
   */
  private static createNotificationChannels(): void {
    const channels = [
      {
        channelId: 'default',
        channelName: 'Default Notifications',
        channelDescription: 'Default notification channel',
        importance: Importance.DEFAULT,
        vibrate: true,
      },
      {
        channelId: 'reminders',
        channelName: 'Reminders',
        channelDescription: 'Todo and note reminders',
        importance: Importance.HIGH,
        vibrate: true,
        sound: 'default',
      },
      {
        channelId: 'sync',
        channelName: 'Sync Updates',
        channelDescription: 'Data synchronization updates',
        importance: Importance.LOW,
        vibrate: false,
      },
    ];

    channels.forEach(channel => {
      PushNotification.createChannel(
        {
          channelId: channel.channelId,
          channelName: channel.channelName,
          channelDescription: channel.channelDescription,
          importance: channel.importance,
          vibrate: channel.vibrate,
          sound: channel.sound,
        },
        (created) => {
          console.log(`Channel ${channel.channelId} created:`, created);
        }
      );
    });
  }

  /**
   * Initialize Firebase messaging
   */
  private static async initializeFirebaseMessaging(): Promise<void> {
    try {
      // Get FCM token
      this.fcmToken = await messaging().getToken();
      console.log('FCM Token:', this.fcmToken);

      // Listen for token refresh
      messaging().onTokenRefresh(token => {
        console.log('FCM Token refreshed:', token);
        this.fcmToken = token;
        // Here you would typically send the new token to your server
        this.sendTokenToServer(token);
      });

    } catch (error) {
      console.error('Failed to initialize Firebase messaging:', error);
    }
  }

  /**
   * Setup Firebase message handlers
   */
  private static setupMessageHandlers(): void {
    // Handle background messages
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('Message handled in the background:', remoteMessage);
      this.handleBackgroundMessage(remoteMessage);
    });

    // Handle foreground messages
    messaging().onMessage(async (remoteMessage) => {
      console.log('Message received in foreground:', remoteMessage);
      this.handleForegroundMessage(remoteMessage);
    });

    // Handle notification opened from quit state
    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) {
          console.log('Notification caused app to open from quit state:', remoteMessage);
          this.handleNotificationOpen(remoteMessage);
        }
      });

    // Handle notification opened from background state
    messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log('Notification caused app to open from background state:', remoteMessage);
      this.handleNotificationOpen(remoteMessage);
    });
  }

  /**
   * Show local notification
   */
  static showNotification(payload: NotificationPayload): void {
    const notification: any = {
      title: payload.title,
      message: payload.body,
      channelId: payload.channelId || 'default',
      priority: payload.priority || 'default',
      vibrate: payload.vibrate !== false,
      playSound: true,
      soundName: payload.sound || 'default',
      largeIcon: payload.largeIcon,
      smallIcon: payload.smallIcon || 'ic_notification',
      color: payload.color || '#007AFF',
      tag: payload.tag,
      group: payload.group,
      ongoing: payload.ongoing || false,
      autoCancel: payload.autoCancel !== false,
      userInfo: payload.data || {},
    };

    if (payload.scheduleDate) {
      notification.date = payload.scheduleDate;
    }

    PushNotification.localNotification(notification);
  }

  /**
   * Schedule a notification
   */
  static scheduleNotification(payload: NotificationPayload & { scheduleDate: Date }): void {
    this.showNotification(payload);
  }

  /**
   * Cancel a notification
   */
  static cancelNotification(id: string): void {
    PushNotification.cancelLocalNotification(id);
  }

  /**
   * Cancel all notifications
   */
  static cancelAllNotifications(): void {
    PushNotification.cancelAllLocalNotifications();
  }

  /**
   * Get FCM token
   */
  static getFCMToken(): string | null {
    return this.fcmToken;
  }

  /**
   * Handle foreground messages
   */
  private static handleForegroundMessage(remoteMessage: FirebaseMessagingTypes.RemoteMessage): void {
    const { notification, data } = remoteMessage;
    
    if (notification) {
      // Show local notification for foreground messages
      this.showNotification({
        title: notification.title || 'Notification',
        body: notification.body || '',
        data,
        channelId: data?.channelId as string,
      });
    }
  }

  /**
   * Handle background messages
   */
  private static handleBackgroundMessage(remoteMessage: FirebaseMessagingTypes.RemoteMessage): void {
    console.log('Processing background message:', remoteMessage);
    // Perform background processing here
  }

  /**
   * Handle notification tap
   */
  private static handleNotificationTap(notification: any): void {
    console.log('Notification tapped:', notification);
    
    // Navigate based on notification data
    if (notification.data) {
      this.navigateFromNotification(notification.data);
    }
  }

  /**
   *