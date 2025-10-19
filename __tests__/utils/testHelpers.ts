// Test utilities and mocks

// Mock type that matches what the component functions expect
type MockOrder = Omit<import('@/types/Order').Order, 'id'> & { id: string };

export const createMockUser = (overrides = {}) => ({
  id: 'user-id',
  email: 'test@example.com',
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  last_sign_in_at: '2023-01-01T00:00:00Z',
  role: 'authenticated',
  ...overrides,
});

export const createMockSession = (overrides = {}) => ({
  access_token: 'access-token',
  refresh_token: 'refresh-token',
  expires_in: 3600,
  expires_at: Date.now() + 3600000,
  token_type: 'bearer',
  user: createMockUser(),
  ...overrides,
});

export const createMockAuthError = (message = 'Auth error', code = 'auth_error') => ({
  message,
  code,
  status: 400,
  __isAuthError: true,
  name: 'AuthError',
});

export const createMockOrder = (overrides = {}): MockOrder => ({
  id: `order-${Math.floor(Math.random() * 10000)}`,
  order_code: 'ORD-001',
  customer_name: 'Test Customer',
  status: 'Pendiente' as const,
  payment_method: null,
  total: 100,
  items: [
    {
      id: 'item-1',
      name: 'Test Item',
      price: 50,
      quantity: 2,
    }
  ],
  created_at: '2023-01-01T00:00:00Z',
  business_id: 'business-id',
  ...overrides,
});

export const createMockMenuItem = (overrides = {}) => ({
  id: 'menu-item-id',
  name: 'Test Item',
  price: 25,
  category: 'Main Dishes',
  business_id: 'business-id',
  created_at: '2023-01-01T00:00:00Z',
  ...overrides,
});

export const createMockBusiness = (overrides = {}) => ({
  id: 'business-id',
  name: 'Test Business',
  owner_id: 'user-id',
  created_at: '2023-01-01T00:00:00Z',
  ...overrides,
});

export const createMockUserProfile = (overrides = {}) => ({
  id: 'profile-id',
  user_id: 'user-id',
  business_id: 'business-id',
  full_name: 'Test User',
  role: 'Admin' as const,
  created_at: '2023-01-01T00:00:00Z',
  ...overrides,
});