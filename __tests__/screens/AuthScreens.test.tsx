import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import SignUpScreen from '@/screens/auth/SignUpScreen';
import ProfileSetupScreen from '@/screens/auth/ProfileSetupScreen';
import EmailConfirmationScreen from '@/screens/auth/EmailConfirmationScreen';

// Mock Alert
jest.spyOn(Alert, 'alert');

// Mock the useAuth hook
const mockSignUp = jest.fn();
const mockSignOut = jest.fn();
const mockCompleteRegistration = jest.fn();
const mockResendConfirmation = jest.fn();
const mockVerifySignUpCode = jest.fn();

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    signUp: mockSignUp,
    signOut: mockSignOut,
    completeRegistration: mockCompleteRegistration,
    resendConfirmation: mockResendConfirmation,
    verifySignUpCode: mockVerifySignUpCode,
  }),
}));

describe('Authentication Screens - Simple Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Alert.alert as jest.Mock).mockClear();
  });

  describe('SignUpScreen', () => {
    const mockOnNavigateToLogin = jest.fn();
    const mockOnNavigateToConfirmation = jest.fn();

    const renderScreen = () => 
      render(
        <SignUpScreen 
          onNavigateToLogin={mockOnNavigateToLogin}
          onNavigateToConfirmation={mockOnNavigateToConfirmation}
        />
      );

    it('renders signup form elements', () => {
      const { getByPlaceholderText, getAllByText } = renderScreen();

      expect(getByPlaceholderText('Correo electrónico')).toBeTruthy();
      expect(getByPlaceholderText('Contraseña')).toBeTruthy();
      expect(getByPlaceholderText('Confirmar contraseña')).toBeTruthy();
      
      // Should have "Crear Cuenta" text (in title and button)
      const crearCuentaElements = getAllByText('Crear Cuenta');
      expect(crearCuentaElements.length).toBeGreaterThan(0);
    });

    it('validates empty email', async () => {
      const { getAllByText } = renderScreen();

      // Get the button (should be the second occurrence)
      const signUpButtons = getAllByText('Crear Cuenta');
      const signUpButton = signUpButtons[signUpButtons.length - 1]; // Get the last one (button)
      fireEvent.press(signUpButton);

      expect(Alert.alert).toHaveBeenCalledWith('Error', 'El correo electrónico es requerido');
    });

    it('validates invalid email format', async () => {
      const { getByPlaceholderText, getAllByText } = renderScreen();

      const emailInput = getByPlaceholderText('Correo electrónico');
      fireEvent.changeText(emailInput, 'invalid-email');

      const signUpButtons = getAllByText('Crear Cuenta');
      const signUpButton = signUpButtons[signUpButtons.length - 1];
      fireEvent.press(signUpButton);

      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Ingresa un correo electrónico válido');
    });

    it('validates password length', async () => {
      const { getByPlaceholderText, getAllByText } = renderScreen();

      const emailInput = getByPlaceholderText('Correo electrónico');
      const passwordInput = getByPlaceholderText('Contraseña');

      fireEvent.changeText(emailInput, 'test@example.com');
      fireEvent.changeText(passwordInput, '123');

      const signUpButtons = getAllByText('Crear Cuenta');
      const signUpButton = signUpButtons[signUpButtons.length - 1];
      fireEvent.press(signUpButton);

      expect(Alert.alert).toHaveBeenCalledWith('Error', 'La contraseña debe tener al menos 6 caracteres');
    });

    it('validates password confirmation match', async () => {
      const { getByPlaceholderText, getAllByText } = renderScreen();

      const emailInput = getByPlaceholderText('Correo electrónico');
      const passwordInput = getByPlaceholderText('Contraseña');
      const confirmInput = getByPlaceholderText('Confirmar contraseña');

      fireEvent.changeText(emailInput, 'test@example.com');
      fireEvent.changeText(passwordInput, 'password123');
      fireEvent.changeText(confirmInput, 'different123');

      const signUpButtons = getAllByText('Crear Cuenta');
      const signUpButton = signUpButtons[signUpButtons.length - 1];
      fireEvent.press(signUpButton);

      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Las contraseñas no coinciden');
    });

    it('navigates to sign in screen', () => {
      const { getByText } = renderScreen();

      const signInLink = getByText('Iniciar Sesión');
      fireEvent.press(signInLink);

      expect(mockOnNavigateToLogin).toHaveBeenCalled();
    });
  });

  describe('ProfileSetupScreen', () => {
    const renderScreen = () => 
      render(<ProfileSetupScreen />);

    it('renders profile setup form elements', () => {
      const { getByText, getByPlaceholderText } = renderScreen();

      expect(getByText('Cuéntanos sobre ti')).toBeTruthy();
      expect(getByPlaceholderText('Ej: Juan Pérez')).toBeTruthy();
      expect(getByPlaceholderText('Ej: Restaurante El Buen Sabor')).toBeTruthy();
      expect(getByText('Completar Registro')).toBeTruthy();
    });

    it('validates empty name', async () => {
      const { getByText } = renderScreen();

      const completeButton = getByText('Completar Registro');
      fireEvent.press(completeButton);

      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Tu nombre es requerido');
    });

    it('validates empty business name', async () => {
      const { getByText, getByPlaceholderText } = renderScreen();

      const nameInput = getByPlaceholderText('Ej: Juan Pérez');
      fireEvent.changeText(nameInput, 'Juan Pérez');

      const completeButton = getByText('Completar Registro');
      fireEvent.press(completeButton);

      expect(Alert.alert).toHaveBeenCalledWith('Error', 'El nombre del negocio es requerido');
    });
  });

  describe('EmailConfirmationScreen', () => {
    const mockOnNavigateToProfile = jest.fn();
    const mockOnNavigateBack = jest.fn();

    const renderScreen = (email = 'test@example.com') => 
      render(
        <EmailConfirmationScreen 
          email={email}
          onNavigateToProfile={mockOnNavigateToProfile}
          onNavigateBack={mockOnNavigateBack}
        />
      );

    it('renders email confirmation screen elements', () => {
      const { getByText } = renderScreen();

      expect(getByText('Verifica tu correo')).toBeTruthy();
      expect(getByText('test@example.com')).toBeTruthy();
      expect(getByText('Hemos enviado un código de 6 dígitos a')).toBeTruthy();
      expect(getByText('Ingresa el código')).toBeTruthy();
    });

    it('displays correct email address', () => {
      const { getByText } = renderScreen('custom@example.com');

      expect(getByText('custom@example.com')).toBeTruthy();
    });

    it('renders change email button', () => {
      const { getByText } = renderScreen();

      const changeEmailButton = getByText('Cambiar correo');
      fireEvent.press(changeEmailButton);

      expect(mockOnNavigateBack).toHaveBeenCalled();
    });
  });
});