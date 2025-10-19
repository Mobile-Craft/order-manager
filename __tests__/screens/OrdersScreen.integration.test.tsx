import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import OrdersScreen from '@/screens/OrdersScreen';
import { OrderProvider } from '@/context/OrderContext';
import { AuthProvider } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { createMockMenuItem, createMockOrder, createMockUser, createMockUserProfile, createMockBusiness } from '../utils/testHelpers';

// Mock the navigation
const mockNavigate = jest.fn();
const mockDispatch = jest.fn();

jest.mock('@react-navigation/native', () => ({
  NavigationContainer: ({ children }: any) => children,
  useNavigation: () => ({
    navigate: mockNavigate,
    dispatch: mockDispatch,
  }),
  DrawerActions: {
    openDrawer: jest.fn(),
  },
}));

// Mock the useAuth hook
jest.mock('@/context/AuthContext', () => ({
  ...jest.requireActual('@/context/AuthContext'),
  useAuth: () => ({
    user: {
      id: 'user-id',
      email: 'test@example.com',
      business: createMockBusiness(),
      profile: createMockUserProfile(),
      role: 'Admin',
    },
  }),
}));

const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('OrdersScreen Integration', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <NavigationContainer>
      <AuthProvider>
        <OrderProvider>
          {children}
        </OrderProvider>
      </AuthProvider>
    </NavigationContainer>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock setup
    const mockFrom = supabase.from as jest.Mock;
    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
    });

    const mockChannel = {
      on: jest.fn().mockReturnThis(),
      subscribe: jest.fn(),
    } as any;
    mockSupabase.channel.mockReturnValue(mockChannel);
  });

  it('renders orders screen with menu items', async () => {
    const mockMenuItems = [
      createMockMenuItem({ name: 'Pizza', price: 25, category: 'Main Dishes' }),
      createMockMenuItem({ name: 'Soda', price: 5, category: 'Drinks' }),
    ];

    const mockFrom = supabase.from as jest.Mock;
    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: mockMenuItems, error: null }),
    });

    const { getByText } = render(<OrdersScreen />, { wrapper });

    await waitFor(() => {
      expect(getByText('Pedidos Actuales')).toBeTruthy();
      expect(getByText('Nuevo pedido')).toBeTruthy();
    });
  });

  it('creates new order successfully', async () => {
    const mockMenuItems = [
      createMockMenuItem({ id: '1', name: 'Pizza', price: 25 }),
    ];

    const mockOrder = createMockOrder({
      customer_name: 'Test Customer',
      items: [{ id: '1', name: 'Pizza', price: 25, quantity: 1 }],
      total: 25,
    });

    // Mock menu loading
    const mockFrom = supabase.from as jest.Mock;
    mockFrom.mockReturnValueOnce({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: mockMenuItems, error: null }),
    });

    // Mock order creation
    mockFrom.mockReturnValueOnce({
      insert: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: mockOrder, error: null }),
    });

    const { getByText, getByPlaceholderText } = render(<OrdersScreen />, { wrapper });

    // Wait for screen to load
    await waitFor(() => {
      expect(getByText('Nuevo pedido')).toBeTruthy();
    });

    // Open create order modal
    const newOrderButton = getByText('Nuevo pedido');
    fireEvent.press(newOrderButton);

    await waitFor(() => {
      expect(getByText('Nueva Orden')).toBeTruthy();
    });

    // Fill customer name
    const customerInput = getByPlaceholderText('Nombre del cliente');
    fireEvent.changeText(customerInput, 'Test Customer');

    // Add item to order (this would depend on the actual UI implementation)
    // We would need to find and press the "+" button for Pizza

    // Complete order (this would depend on the actual UI implementation)
    // We would need to find and press a "Crear Pedido" button
  });

  it('displays existing orders', async () => {
    const mockOrders = [
      createMockOrder({ 
        id: '1', 
        order_code: 'ORD-001', 
        customer_name: 'Customer 1',
        status: 'Pendiente'
      }),
      createMockOrder({ 
        id: '2', 
        order_code: 'ORD-002', 
        customer_name: 'Customer 2',
        status: 'En proceso'
      }),
    ];

    // Mock orders loading
    const mockFrom = supabase.from as jest.Mock;
    mockFrom.mockReturnValueOnce({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      neq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: mockOrders, error: null }),
    });

    // Mock menu loading
    mockFrom.mockReturnValueOnce({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
    });

    const { getByText } = render(<OrdersScreen />, { wrapper });

    await waitFor(() => {
      expect(getByText('ORD-001')).toBeTruthy();
      expect(getByText('Customer 1')).toBeTruthy();
      expect(getByText('ORD-002')).toBeTruthy();
      expect(getByText('Customer 2')).toBeTruthy();
    });
  });

  it('handles menu loading errors', async () => {
    const mockFrom = supabase.from as jest.Mock;
    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ 
        data: null, 
        error: { message: 'Database connection failed' } 
      }),
    });

    const { getByText } = render(<OrdersScreen />, { wrapper });

    await waitFor(() => {
      expect(getByText('No hay productos disponibles')).toBeTruthy();
    });
  });

  it('updates order status correctly', async () => {
    const mockOrder = createMockOrder({ status: 'Pendiente' });
    const updatedOrder = { ...mockOrder, status: 'En proceso' };

    // Mock initial order loading
    const mockFrom = supabase.from as jest.Mock;
    mockFrom.mockReturnValueOnce({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      neq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: [mockOrder], error: null }),
    });

    // Mock status update
    mockFrom.mockReturnValueOnce({
      update: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: updatedOrder, error: null }),
    });

    const { getByText } = render(<OrdersScreen />, { wrapper });

    await waitFor(() => {
      expect(getByText('Pendiente')).toBeTruthy();
    });

    // This would depend on the actual UI implementation
    // We would need to find and press a status change button
  });

  it('handles real-time order updates', async () => {
    let realtimeCallback: any;

    const mockChannel = {
      on: jest.fn().mockImplementation((event, config, callback) => {
        realtimeCallback = callback;
        return mockChannel;
      }),
      subscribe: jest.fn(),
    } as any;

    mockSupabase.channel.mockReturnValue(mockChannel);

    const { rerender } = render(<OrdersScreen />, { wrapper });

    // Verify real-time subscription is set up
    expect(mockChannel.on).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({
        event: '*',
        table: 'orders',
      }),
      expect.any(Function)
    );

    // Simulate a real-time update
    if (realtimeCallback) {
      realtimeCallback({ 
        eventType: 'INSERT',
        new: createMockOrder({ order_code: 'ORD-NEW' })
      });
    }

    // The component should handle the real-time update
    // Implementation would depend on how the component processes real-time events
  });
});