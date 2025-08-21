import { Middleware, isAction } from '@reduxjs/toolkit';
import NetInfo from '@react-native-community/netinfo';
import { MMKVLoader } from 'react-native-mmkv';
import { SyncAction } from '@/types';

const offlineStorage = new MMKVLoader().withInstanceID('offline-queue').initialize();

interface OfflineAction {
  type: string;
  payload: any;
  meta: {
    offline: boolean;
    entity?: 'todo' | 'note';
    operation?: 'CREATE' | 'UPDATE' | 'DELETE';
    optimistic?: boolean;
  };
}

class OfflineQueue {
  private queue: SyncAction[] = [];
  private isOnline: boolean = true;
  private processing: boolean = false;

  constructor() {
    this.loadQueue();
    this.setupNetworkListener();
  }

  private loadQueue() {
    try {
      const queueData = offlineStorage.getString('offline_queue');
      if (queueData) {
        this.queue = JSON.parse(queueData);
      }
    } catch (error) {
      console.error('Failed to load offline queue:', error);
      this.queue = [];
    }
  }

  private saveQueue() {
    try {
      offlineStorage.setString('offline_queue', JSON.stringify(this.queue));
    } catch (error) {
      console.error('Failed to save offline queue:', error);
    }
  }

  private setupNetworkListener() {
    NetInfo.addEventListener(state => {
      const wasOffline = !this.isOnline;
      this.isOnline = state.isConnected ?? false;
      
      if (wasOffline && this.isOnline) {
        console.log('Network restored, processing offline queue...');
        this.processQueue();
      }
    });
  }

  addAction(action: OfflineAction, timestamp: string = new Date().toISOString()) {
    if (!action.meta?.offline) return;

    const syncAction: SyncAction = {
      id: `${timestamp}_${Math.random().toString(36).substr(2, 9)}`,
      type: action.meta.operation || 'UPDATE',
      entity: action.meta.entity || 'todo',
      data: action.payload,
      timestamp,
      retryCount: 0,
      synced: false,
    };

    this.queue.push(syncAction);
    this.saveQueue();

    if (this.isOnline) {
      this.processQueue();
    }
  }

  async processQueue() {
    if (this.processing || !this.isOnline || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    try {
      const unprocessedActions = this.queue.filter(action => !action.synced);
      
      for (const action of unprocessedActions) {
        try {
          await this.processAction(action);
          action.synced = true;
          action.retryCount = 0;
        } catch (error) {
          console.error(`Failed to process action ${action.id}:`, error);
          action.retryCount += 1;
          
          // Remove actions that have failed too many times
          if (action.retryCount > 3) {
            console.warn(`Removing action ${action.id} after ${action.retryCount} failed attempts`);
            const index = this.queue.indexOf(action);
            if (index > -1) {
              this.queue.splice(index, 1);
            }
          }
        }
      }

      // Clean up processed actions
      this.queue = this.queue.filter(action => !action.synced || action.retryCount <= 3);
      this.saveQueue();
      
    } finally {
      this.processing = false;
    }
  }

  private async processAction(action: SyncAction): Promise<void> {
    // This would make the actual API call based on the action
    // For now, we'll simulate the API call
    
    console.log(`Processing offline action: ${action.type} ${action.entity}`, action.data);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Here you would make the actual API call:
    // switch (action.entity) {
    //   case 'todo':
    //     return this.processTodoAction(action);
    //   case 'note':
    //     return this.processNoteAction(action);
    // }
  }

  private async processTodoAction(action: SyncAction): Promise<void> {
    // Implementation would depend on your API client
    // Example:
    // const api = getApiClient();
    // switch (action.type) {
    //   case 'CREATE':
    //     await api.createTodo(action.data);
    //     break;
    //   case 'UPDATE':
    //     await api.updateTodo(action.data.id, action.data);
    //     break;
    //   case 'DELETE':
    //     await api.deleteTodo(action.data.id);
    //     break;
    // }
  }

  getQueueStatus() {
    return {
      total: this.queue.length,
      pending: this.queue.filter(a => !a.synced).length,
      failed: this.queue.filter(a => a.retryCount > 0).length,
      isOnline: this.isOnline,
      processing: this.processing,
    };
  }

  clearQueue() {
    this.queue = [];
    this.saveQueue();
  }
}

const offlineQueue = new OfflineQueue();

export const offlineMiddleware: Middleware = store => next => action => {
  // Check if this is an action that should be queued for offline sync
  if (isAction(action) && action.meta?.offline) {
    const timestamp = new Date().toISOString();
    
    // Add to offline queue
    offlineQueue.addAction(action as OfflineAction, timestamp);
    
    // If optimistic, apply the action immediately
    if (action.meta.optimistic) {
      return next(action);
    }
    
    // If not online, don't execute the action (it will be queued)
    const networkState = offlineQueue.getQueueStatus();
    if (!networkState.isOnline) {
      console.log('Offline: Queueing action for later sync', action.type);
      return;
    }
  }

  return next(action);
};

// Export for external access
export { offlineQueue };