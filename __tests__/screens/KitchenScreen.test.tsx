import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import KitchenScreen from '@/screens/KitchenScreen';
import { useOrders } from '@/context/OrderContext';
import { createMockOrder } from '@/__tests__/utils/testHelpers';

// Mock the useOrders hook
const mockUpdateOrderStatus = jest.fn();
const mockOrders = [
  createMockOrder({
    id: '1',
    table_number: 5,
    total: 25.50,
    status: 'pending' as any,
    created_at: new Date('2024-01-15T10:30:00').toISOString(),
    items: [
      {
        id: 'item-1',
        order_id: '1',
        menu_item_id: 'menu-1',
        quantity: 2,
        unit_price: 12.50,
        notes: 'Sin cebolla',
        created_at: new Date().toISOString(),
        menu_item: {
          id: 'menu-1',
          name: 'Hamburguesa Clásica',
          price: 12.50,
          business_id: 'business-1',
          category: 'Platos principales',
          description: '',
          is_available: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      },
      {
        id: 'item-2',
        order_id: '1',
        menu_item_id: 'menu-2',
        quantity: 1,
        unit_price: 5.00,
        notes: '',
        created_at: new Date().toISOString(),
        menu_item: {
          id: 'menu-2',
          name: 'Papas Fritas',
          price: 5.00,
          business_id: 'business-1',
          category: 'Acompañamientos',
          description: '',
          is_available: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      }
    ]
  }),
  createMockOrder({
    id: '2',
    table_number: 3,
    total: 18.75,
    status: 'in_progress' as any,
    created_at: new Date('2024-01-15T10:45:00').toISOString(),
    items: [
      {
        id: 'item-3',
        order_id: '2',
        menu_item_id: 'menu-3',
        quantity: 1,
        unit_price: 18.75,
        notes: 'Extra queso',
        created_at: new Date().toISOString(),
        menu_item: {
          id: 'menu-3',
          name: 'Pizza Margherita',
          price: 18.75,
          business_id: 'business-1',
          category: 'Pizzas',
          description: '',
          is_available: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      }
    ]
  }),
  createMockOrder({
    id: '3',
    table_number: 7,
    total: 32.00,
    status: 'ready' as any,
    created_at: new Date('2024-01-15T11:00:00').toISOString(),
    items: [
      {
        id: 'item-4',
        order_id: '3',
        menu_item_id: 'menu-4',
        quantity: 2,
        unit_price: 16.00,
        notes: 'Con pollo extra',
        created_at: new Date().toISOString(),
        menu_item: {
          id: 'menu-4',
          name: 'Ensalada César',
          price: 16.00,
          business_id: 'business-1',
          category: 'Ensaladas',
          description: '',
          is_available: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      }
    ]
  })
];

jest.mock('@/context/OrderContext', () => ({
  useOrders: jest.fn()
}));

const mockedUseOrders = useOrders as jest.MockedFunction<typeof useOrders>;

describe('KitchenScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseOrders.mockReturnValue({
      orders: mockOrders as any,
      deliveredOrders: [],
      addOrder: jest.fn(),
      updateOrderStatus: mockUpdateOrderStatus,
      completeOrder: jest.fn(),
      getSalesData: jest.fn(),
      isLoading: false
    });
  });

  it('renders kitchen screen correctly', () => {
    const { getByText } = render(<KitchenScreen />);

    expect(getByText('Cocina')).toBeTruthy();
    expect(getByText('Pendientes')).toBeTruthy();
    expect(getByText('En Proceso')).toBeTruthy();
    expect(getByText('Listos')).toBeTruthy();
  });

  it('displays orders in correct status columns', () => {
    const { getByText } = render(<KitchenScreen />);

    // Check pending orders
    expect(getByText('Mesa 5')).toBeTruthy();
    expect(getByText('$25.50')).toBeTruthy();

    // Check in progress orders
    expect(getByText('Mesa 3')).toBeTruthy();
    expect(getByText('$18.75')).toBeTruthy();

    // Check ready orders
    expect(getByText('Mesa 7')).toBeTruthy();
    expect(getByText('$32.00')).toBeTruthy();
  });

  it('shows order items and notes', () => {
    const { getByText } = render(<KitchenScreen />);

    // Check order items
    expect(getByText('2x Hamburguesa Clásica')).toBeTruthy();
    expect(getByText('1x Papas Fritas')).toBeTruthy();
    expect(getByText('1x Pizza Margherita')).toBeTruthy();
    expect(getByText('2x Ensalada César')).toBeTruthy();

    // Check notes
    expect(getByText('Sin cebolla')).toBeTruthy();
    expect(getByText('Extra queso')).toBeTruthy();
    expect(getByText('Con pollo extra')).toBeTruthy();
  });

  it('moves order from pending to in progress', async () => {
    const { getByText } = render(<KitchenScreen />);

    // Find the "Iniciar" button for the pending order
    const startButton = getByText('Iniciar');
    fireEvent.press(startButton);

    await waitFor(() => {
      expect(mockUpdateOrderStatus).toHaveBeenCalledWith('1', 'in_progress');
    });
  });

  it('moves order from in progress to ready', async () => {
    const { getByText } = render(<KitchenScreen />);

    // Find the "Marcar Listo" button for the in progress order
    const readyButton = getByText('Marcar Listo');
    fireEvent.press(readyButton);

    await waitFor(() => {
      expect(mockUpdateOrderStatus).toHaveBeenCalledWith('2', 'ready');
    });
  });

  it('moves order from ready to completed', async () => {
    const { getByText } = render(<KitchenScreen />);

    // Find the "Entregar" button for the ready order
    const deliverButton = getByText('Entregar');
    fireEvent.press(deliverButton);

    await waitFor(() => {
      expect(mockUpdateOrderStatus).toHaveBeenCalledWith('3', 'completed');
    });
  });

  it('displays empty state when no orders', () => {
    mockedUseOrders.mockReturnValue({
      orders: [],
      deliveredOrders: [],
      addOrder: jest.fn(),
      updateOrderStatus: mockUpdateOrderStatus,
      completeOrder: jest.fn(),
      getSalesData: jest.fn(),
      isLoading: false
    });

    const { getByText } = render(<KitchenScreen />);

    expect(getByText('No hay pedidos pendientes')).toBeTruthy();
    expect(getByText('No hay pedidos en proceso')).toBeTruthy();
    expect(getByText('No hay pedidos listos')).toBeTruthy();
  });

  it('displays loading state', () => {
    mockedUseOrders.mockReturnValue({
      orders: [],
      deliveredOrders: [],
      addOrder: jest.fn(),
      updateOrderStatus: mockUpdateOrderStatus,
      completeOrder: jest.fn(),
      getSalesData: jest.fn(),
      isLoading: true
    });

    const { getByText } = render(<KitchenScreen />);

    expect(getByText('Cargando pedidos...')).toBeTruthy();
  });

  it('handles order status update errors gracefully', async () => {
    mockUpdateOrderStatus.mockRejectedValue(new Error('Network error'));

    const { getByText } = render(<KitchenScreen />);

    const startButton = getByText('Iniciar');
    fireEvent.press(startButton);

    await waitFor(() => {
      expect(mockUpdateOrderStatus).toHaveBeenCalledWith('1', 'in_progress');
    });

    // Should show error message
    await waitFor(() => {
      expect(getByText('Error al actualizar el pedido')).toBeTruthy();
    });
  });

  it('displays order creation time', () => {
    const { getByText } = render(<KitchenScreen />);

    // Check if time is displayed (format might vary)
    expect(getByText('10:30')).toBeTruthy();
    expect(getByText('10:45')).toBeTruthy();
    expect(getByText('11:00')).toBeTruthy();
  });

  it('filters orders correctly by status', () => {
    const { queryByText } = render(<KitchenScreen />);

    // Pending column should only show pending orders
    const pendingSection = queryByText('Mesa 5')?.parent;
    expect(pendingSection).toBeTruthy();

    // In progress column should only show in_progress orders  
    const inProgressSection = queryByText('Mesa 3')?.parent;
    expect(inProgressSection).toBeTruthy();

    // Ready column should only show ready orders
    const readySection = queryByText('Mesa 7')?.parent;
    expect(readySection).toBeTruthy();
  });

  it('shows total amount correctly formatted', () => {
    const { getByText } = render(<KitchenScreen />);

    // Check currency formatting
    expect(getByText('$25.50')).toBeTruthy();
    expect(getByText('$18.75')).toBeTruthy();
    expect(getByText('$32.00')).toBeTruthy();
  });

  it('handles multiple items with same name correctly', () => {
    const orderWithDuplicates = [{
      ...mockOrders[0],
      items: [
        {
          id: 'item-1',
          name: 'Hamburguesa',
          quantity: 2,
          price: 12.50,
          notes: 'Sin cebolla'
        },
        {
          id: 'item-2',
          name: 'Hamburguesa',
          quantity: 1,
          price: 12.50,
          notes: 'Con extra bacon'
        }
      ]
    }];

    mockedUseOrders.mockReturnValue({
      orders: orderWithDuplicates as any,
      deliveredOrders: [],
      addOrder: jest.fn(),
      updateOrderStatus: mockUpdateOrderStatus,
      completeOrder: jest.fn(),
      getSalesData: jest.fn(),
      isLoading: false
    });

    const { getByText } = render(<KitchenScreen />);

    expect(getByText('2x Hamburguesa')).toBeTruthy();
    expect(getByText('1x Hamburguesa')).toBeTruthy();
    expect(getByText('Sin cebolla')).toBeTruthy();
    expect(getByText('Con extra bacon')).toBeTruthy();
  });
});