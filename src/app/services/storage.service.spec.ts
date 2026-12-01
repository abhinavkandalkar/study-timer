import { TestBed } from '@angular/core/testing';
import { STORAGE_BACKEND, StorageService } from './storage.service';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
  };
}

describe('StorageService', () => {
  it('stores and retrieves JSON-serialized values via STORAGE_BACKEND', () => {
    const memoryStorage = createMemoryStorage();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: memoryStorage }],
    });
    const service = TestBed.inject(StorageService);

    service.setItem('study-timer:test', { subject: 'Math', count: 2 });

    expect(memoryStorage.getItem('study-timer:test')).toBe('{"subject":"Math","count":2}');
    expect(service.getItem('study-timer:test', { subject: '', count: 0 })).toEqual({
      subject: 'Math',
      count: 2,
    });
  });

  it('returns the fallback value when the key does not exist', () => {
    const memoryStorage = createMemoryStorage();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: memoryStorage }],
    });
    const service = TestBed.inject(StorageService);

    expect(service.getItem('missing-key', ['Math'])).toEqual(['Math']);
  });

  it('returns the fallback value when stored data is malformed JSON', () => {
    const memoryStorage = createMemoryStorage();
    memoryStorage.setItem('corrupt-key', '{invalid-json');
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: memoryStorage }],
    });
    const service = TestBed.inject(StorageService);

    expect(service.getItem('corrupt-key', { ok: true })).toEqual({ ok: true });
  });

  it('removes a stored key via removeItem', () => {
    const memoryStorage = createMemoryStorage();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: memoryStorage }],
    });
    const service = TestBed.inject(StorageService);

    service.setItem('temp-key', 'value');
    service.removeItem('temp-key');

    expect(memoryStorage.getItem('temp-key')).toBeNull();
    expect(service.getItem('temp-key', 'fallback')).toBe('fallback');
  });

  it('handles a null STORAGE_BACKEND safely without throwing', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: null }],
    });
    const service = TestBed.inject(StorageService);

    expect(() => service.setItem('k', { a: 1 })).not.toThrow();
    expect(service.getItem('k', 'default')).toBe('default');
    expect(() => service.removeItem('k')).not.toThrow();
  });

  it('handles storage backend errors safely without throwing', () => {
    const throwingStorage: Storage = {
      length: 0,
      clear: () => {
        throw new Error('blocked');
      },
      key: () => null,
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_BACKEND, useValue: throwingStorage }],
    });
    const service = TestBed.inject(StorageService);

    expect(() => service.setItem('k', 'v')).not.toThrow();
    expect(service.getItem('k', 'fallback')).toBe('fallback');
    expect(() => service.removeItem('k')).not.toThrow();
  });
});
