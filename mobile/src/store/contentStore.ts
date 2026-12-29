import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Post {
  id: string;
  batchId: string;
  platformId: string;
  platformName: string;
  content: string;
  hashtags: string[];
  imageDescription?: string;
  mediaUrls?: string[];
  characterCount: number;
  engagementScore: number;
  status: 'draft' | 'queued' | 'publishing' | 'published' | 'failed';
  scheduledAt?: string;
  publishedAt?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

interface ContentState {
  posts: Post[];
  queue: Post[];
  history: Post[];
  isGenerating: boolean;
  isPublishing: boolean;
  generationProgress: number;
  error: string | null;
  
  // Actions
  addPosts: (posts: Post[]) => void;
  updatePost: (id: string, updates: Partial<Post>) => void;
  removePost: (id: string) => void;
  queuePost: (id: string) => void;
  publishPost: (id: string) => Promise<void>;
  publishBatch: (batchId: string) => Promise<void>;
  setGenerating: (isGenerating: boolean, progress?: number) => void;
  setPublishing: (isPublishing: boolean) => void;
  clearQueue: () => void;
  getQueue: () => Post[];
  getHistory: () => Post[];
  getStats: () => { total: number; published: number; failed: number; queued: number; draft: number };
}

export const useContentStore = create<ContentState>()(
  persist(
    (set, get) => ({
      posts: [],
      queue: [],
      history: [],
      isGenerating: false,
      isPublishing: false,
      generationProgress: 0,
      error: null,

      addPosts: (posts) => {
        set(state => {
          // Skip posts whose id already exists — regenerating content for
          // the same batch previously duplicated posts and queue entries.
          const existingIds = new Set(state.posts.map(p => p.id));
          const fresh = posts.filter(p => !existingIds.has(p.id));
          return {
            posts: [...state.posts, ...fresh],
            queue: [...state.queue, ...fresh.filter(p => p.status === 'queued')],
          };
        });
      },

      updatePost: (id, updates) => {
        set(state => ({
          posts: state.posts.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p),
          queue: state.queue.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p),
          history: state.history.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p),
        }));
      },

      removePost: (id) => {
        set(state => ({
          posts: state.posts.filter(p => p.id !== id),
          queue: state.queue.filter(p => p.id !== id),
          history: state.history.filter(p => p.id !== id),
        }));
      },

      queuePost: (id) => {
        const post = get().posts.find(p => p.id === id);
        if (!post) return;
        // Guard: never queue the same post twice, and don't re-queue
        // posts that already went out.
        if (get().queue.some(p => p.id === id)) return;
        if (post.status === 'published' || post.status === 'publishing') return;
        set(state => ({
          posts: state.posts.map(p =>
            p.id === id ? { ...p, status: 'queued' as const, updatedAt: new Date().toISOString() } : p
          ),
          queue: [...state.queue, { ...post, status: 'queued' as const }],
        }));
      },

      publishPost: async (id) => {
        set({ isPublishing: true, error: null });
        try {
          // Simulate API call
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          set(state => {
            const publishedAt = new Date().toISOString();
            const publishedPost = state.posts.find(p => p.id === id);
            return {
              posts: state.posts.map(p =>
                p.id === id
                  ? { ...p, status: 'published' as const, publishedAt }
                  : p
              ),
              queue: state.queue.filter(p => p.id !== id),
              // History must store the PUBLISHED version of the post —
              // previously it stored the pre-publish snapshot, so history
              // showed the post as still queued/draft forever.
              history: publishedPost
                ? [
                    ...state.history.filter(h => h.id !== id),
                    { ...publishedPost, status: 'published' as const, publishedAt },
                  ]
                : state.history,
              isPublishing: false,
            };
          });
        } catch (error) {
          set({ error: 'Failed to publish post', isPublishing: false });
        }
      },

      publishBatch: async (batchId) => {
        set({ isPublishing: true, error: null });
        try {
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          const batchPosts = get().posts.filter(p => p.batchId === batchId);
          
          set(state => ({
            posts: state.posts.map(p => 
              p.batchId === batchId 
                ? { ...p, status: 'published' as const, publishedAt: new Date().toISOString() }
                : p
            ),
            queue: state.queue.filter(p => p.batchId !== batchId),
            history: [...state.history, ...batchPosts],
            isPublishing: false,
          }));
        } catch (error) {
          set({ error: 'Failed to publish batch', isPublishing: false });
        }
      },

      setGenerating: (isGenerating, progress = 0) => {
        set({ isGenerating, generationProgress: progress });
      },

      setPublishing: (isPublishing) => {
        set({ isPublishing });
      },

      clearQueue: () => {
        set({ queue: [] });
      },

      getQueue: () => get().queue,
      getHistory: () => get().history,
      
      getStats: () => {
        // Single pass over the posts instead of five separate filters.
        const stats = { total: 0, published: 0, failed: 0, queued: 0, draft: 0 };
        for (const post of get().posts) {
          stats.total += 1;
          if (post.status === 'published') stats.published += 1;
          else if (post.status === 'failed') stats.failed += 1;
          else if (post.status === 'queued') stats.queued += 1;
          else if (post.status === 'draft') stats.draft += 1;
        }
        return stats;
      },
    }),
    {
      name: 'content-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
