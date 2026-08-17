import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import SignUp from './SignUp';

// Mock useAuth with stable references to avoid infinite render loops
const mockSignup = jest.fn();
const mockNavigate = jest.fn();
const mockLocation = { search: '', state: null, pathname: '/signup' };
// Mutable so tests can simulate an already-authenticated visit
let mockUser: { id: string } | null = null;

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
}));

jest.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    login: jest.fn(),
    signup: mockSignup,
    session: mockUser,
    user: mockUser,
    isLoading: false,
    isUserDataLoading: false,
    setUser: jest.fn(),
    setSession: jest.fn(),
    logout: jest.fn(),
    resetPassword: jest.fn(),
    updatePassword: jest.fn(),
    updateUserProfile: jest.fn(),
  }),
}));

// Mock sonner toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock SEO component
jest.mock('@/components/seo/SEO', () => ({
  SEO: () => null,
}));

// Mock lucide-react icons - use React.createElement to avoid JSX in mock factory
jest.mock('lucide-react', () => {
  const React = require('react');
  return {
    Eye: () => React.createElement('span', { 'data-testid': 'eye-icon' }),
    EyeOff: () => React.createElement('span', { 'data-testid': 'eye-off-icon' }),
    User: () => React.createElement('span', { 'data-testid': 'user-icon' }),
    Mail: () => React.createElement('span', { 'data-testid': 'mail-icon' }),
    Lock: () => React.createElement('span', { 'data-testid': 'lock-icon' }),
    CheckCircle: () => React.createElement('span', { 'data-testid': 'check-circle-icon' }),
  };
});

// Hybrid mock for @/components/ui/form (same as Login.test.tsx):
// - Form = real react-hook-form FormProvider (so useFormContext works inside)
// - FormField = real react-hook-form Controller (real value flow + validation)
// - FormLabel/FormControl/FormItem/FormMessage = lightweight shadcn-style
//   wrappers that keep label<->input association working in jsdom (the real
//   form.tsx uses Radix Slot, which would put the id on a wrapper div instead
//   of the input element, breaking getByLabelText).
jest.mock('@/components/ui/form', () => {
  const React = require('react');
  const { useContext, createContext } = React;
  const { Controller, FormProvider, useFormContext } = require('react-hook-form');

  const FieldContext = createContext(null);
  const ItemContext = createContext(null);

  const FormField = ({ name, control, render }: any) => {
    return React.createElement(
      FieldContext.Provider,
      { value: { name } },
      React.createElement(Controller, { name, control, render })
    );
  };

  const FormItem = ({ children, ...props }: any) => {
    const id = `form-item-${Math.random().toString(36).slice(2, 11)}`;
    return React.createElement(
      ItemContext.Provider,
      { value: { id } },
      React.createElement('div', { ...props }, children)
    );
  };

  const FormLabel = ({ children, htmlFor }: any) => {
    const fieldCtx = useContext(FieldContext);
    const itemCtx = useContext(ItemContext);
    // Use the item context id (same as what FormControl sets on the input)
    const labelHtmlFor = htmlFor || itemCtx?.id || fieldCtx?.name;
    return React.createElement('label', { htmlFor: labelHtmlFor }, children);
  };

  const FormControl = ({ children }: any) => {
    const itemCtx = useContext(ItemContext);
    const id = itemCtx?.id;

    // Recursively find and clone the Input component to add id
    const cloneWithId = (element: any): any => {
      if (!React.isValidElement(element)) return element;

      const childType = typeof element.type === 'string' ? element.type : element.type?.displayName || element.type?.name || (element.type?.$$typeof === Symbol.for('react.forward_ref') ? 'ForwardRef' : null);

      // Only add id to input elements, not buttons
      if (childType === 'input' || childType === 'Input' || childType === 'ForwardRef') {
        // Check if this is actually an input (not a button)
        const elementType = element.props?.type;
        if (elementType !== 'button' && elementType !== 'submit') {
          return React.cloneElement(element, { id });
        }
      }

      // Recursively process children
      if (element.props?.children) {
        const newChildren = React.Children.map(element.props.children, cloneWithId);
        return React.cloneElement(element, { children: newChildren });
      }

      return element;
    };

    return React.createElement('div', null, cloneWithId(children));
  };

  // Renders the real field error (from formState) when present, otherwise the
  // explicit children. Mirrors the real FormMessage behavior (body = error ? error.message : children).
  const FormMessage = ({ children }: any) => {
    const fieldCtx = useContext(FieldContext);
    const formCtx = useFormContext();
    const error = fieldCtx && formCtx
      ? formCtx.getFieldState(fieldCtx.name, formCtx.formState).error
      : undefined;
    if (error) {
      return React.createElement('div', null, String(error.message || error.type || ''));
    }
    return children ? React.createElement('div', null, children) : null;
  };

  return {
    Form: ({ children, ...formApi }: any) =>
      React.createElement(FormProvider, formApi, children),
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
  };
});

// Mock Input component
jest.mock('@/components/ui/input', () => {
  const React = require('react');
  return {
    Input: React.forwardRef((props: any, ref: any) =>
      React.createElement('input', { ...props, ref })
    ),
  };
});

// Mock Button component
jest.mock('@/components/ui/button', () => {
  const React = require('react');
  return {
    Button: React.forwardRef(({ children, onClick, disabled, type, ...props }: any, ref: any) =>
      React.createElement('button', { onClick, disabled, type, ref, ...props }, children)
    ),
  };
});

// Mock Card components
jest.mock('@/components/ui/card', () => {
  const React = require('react');
  return {
    Card: ({ children }: any) => React.createElement('div', null, children),
    CardContent: ({ children }: any) => React.createElement('div', null, children),
    CardDescription: ({ children }: any) => React.createElement('p', null, children),
    CardFooter: ({ children }: any) => React.createElement('div', null, children),
    CardHeader: ({ children }: any) => React.createElement('div', null, children),
    CardTitle: ({ children }: any) => React.createElement('h2', null, children),
  };
});

// Mock Alert components
jest.mock('@/components/ui/alert', () => {
  const React = require('react');
  return {
    Alert: ({ children, variant }: any) => React.createElement('div', { 'data-variant': variant }, children),
    AlertDescription: ({ children }: any) => React.createElement('div', null, children),
  };
});

// Mock Checkbox component to avoid ForwardRef issues
jest.mock('@/components/ui/checkbox', () => {
  const React = require('react');
  return {
    Checkbox: React.forwardRef(({ checked, onCheckedChange, ...props }: any, ref: any) =>
      React.createElement('input', {
        type: 'checkbox',
        checked: !!checked,
        onChange: (e: any) => onCheckedChange?.(e.target.checked),
        ref,
        ...props,
      })
    ),
  };
});

// Mock PasswordStrengthIndicator
jest.mock('@/components/auth/PasswordStrengthIndicator', () => {
  const React = require('react');
  return {
    PasswordStrengthIndicator: ({ password }: { password: string }) =>
      React.createElement('div', { 'data-testid': 'password-strength-indicator' }, password ? 'Password strength' : ''),
  };
});

const renderWithRouter = (ui: React.ReactElement, initialEntries = ['/signup']) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      {ui}
    </MemoryRouter>
  );
};

describe('SignUp Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = null;
  });

  it('should redirect already-authenticated users away from signup', () => {
    mockUser = { id: 'already-logged-in-user' };
    renderWithRouter(<SignUp />);

    expect(screen.queryByLabelText(/first name/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create account/i })).not.toBeInTheDocument();
  });

  it('should render the signup form with all fields', () => {
    renderWithRouter(<SignUp />);

    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^confirm password$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('should render the card title and description', () => {
    renderWithRouter(<SignUp />);

    expect(screen.getByText('Create an account')).toBeInTheDocument();
    expect(screen.getByText(/enter your information to create an account/i)).toBeInTheDocument();
  });

  it('should show validation error for empty first name', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/first name must be at least 2 characters/i)).toBeInTheDocument();
  });

  it('should show validation error for empty last name', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    await user.type(firstNameInput, 'John');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/last name must be at least 2 characters/i)).toBeInTheDocument();
  });

  it('should show validation error for invalid email', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    // NOTE: the page form has no noValidate, so jsdom's native constraint
    // validation would BLOCK submission for 'invalid-email'. 'user@example'
    // passes native type="email" but fails zod's stricter .email() (no TLD),
    // so the real RHF/zod validation path runs.
    await user.type(emailInput, 'user@example');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
  });

  it('should show validation error for short password', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'short');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/password must be at least 8 characters long/i)).toBeInTheDocument();
  });

  it('should show validation error for password without lowercase', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'PASSWORD123!');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/must contain a lowercase letter/i)).toBeInTheDocument();
  });

  it('should show validation error for password without uppercase', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123!');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/must contain an uppercase letter/i)).toBeInTheDocument();
  });

  it('should show validation error for password without number', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password!');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/must contain a number/i)).toBeInTheDocument();
  });

  it('should show validation error for password without special character', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/must contain a special character/i)).toBeInTheDocument();
  });

  it('should show validation error for mismatched passwords', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'DifferentPassword123!');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('should show validation error when terms not accepted', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(await screen.findByText(/you must accept the terms of service/i)).toBeInTheDocument();
  });

  it('should call signup with correct data on valid form submission', async () => {
    const user = userEvent.setup();
    mockSignup.mockResolvedValueOnce(undefined);

    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const termsCheckbox = screen.getByRole('checkbox');

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');
    await user.click(termsCheckbox);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockSignup).toHaveBeenCalledWith('John', 'Doe', 'test@example.com', 'Password123!');
    });
  });

  it('should show success screen after successful signup', async () => {
    const user = userEvent.setup();
    mockSignup.mockResolvedValueOnce(undefined);

    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const termsCheckbox = screen.getByRole('checkbox');

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');
    await user.click(termsCheckbox);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    await waitFor(() => {
      // "Check Your Email" is the CardTitle (h2); "Please check your email..."
      // is a paragraph below — scope to the heading to avoid ambiguity.
      expect(screen.getByRole('heading', { name: /check your email/i })).toBeInTheDocument();
    });

    // Match the actual page text: the description says "verification link",
    // the paragraph says "verification email to:" — assert both real strings.
    expect(screen.getByText(/we've sent a verification link to your email address/i)).toBeInTheDocument();
    expect(screen.getByText(/we've sent a verification email to/i)).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('should show error message when signup fails', async () => {
    const user = userEvent.setup();
    const errorMessage = 'An account with this email already exists. Please try logging in instead.';
    mockSignup.mockRejectedValueOnce(new Error(errorMessage));

    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const termsCheckbox = screen.getByRole('checkbox');

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');
    await user.click(termsCheckbox);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('should show generic error message when signup fails with unknown error', async () => {
    const user = userEvent.setup();
    mockSignup.mockRejectedValueOnce(new Error('Some unexpected error'));

    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const termsCheckbox = screen.getByRole('checkbox');

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');
    await user.click(termsCheckbox);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Some unexpected error')).toBeInTheDocument();
    });
  });

  it('should toggle password visibility', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const passwordInput = screen.getByLabelText(/^password$/i);
    const toggleButtons = screen.getAllByLabelText(/show password/i);

    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(toggleButtons[0]);

    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(toggleButtons[0]);

    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('should toggle confirm password visibility', async () => {
    const user = userEvent.setup();
    renderWithRouter(<SignUp />);

    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const toggleButtons = screen.getAllByLabelText(/show password/i);

    expect(confirmPasswordInput).toHaveAttribute('type', 'password');

    await user.click(toggleButtons[1]);

    expect(confirmPasswordInput).toHaveAttribute('type', 'text');

    await user.click(toggleButtons[1]);

    expect(confirmPasswordInput).toHaveAttribute('type', 'password');
  });

  it('should show "Creating account..." text while submitting', async () => {
    const user = userEvent.setup();
    let resolveSignup: (value: void) => void;
    const signupPromise = new Promise<void>((resolve) => {
      resolveSignup = resolve;
    });
    mockSignup.mockReturnValueOnce(signupPromise);

    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const termsCheckbox = screen.getByRole('checkbox');

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');
    await user.click(termsCheckbox);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(screen.getByText(/creating account\.\.\./i)).toBeInTheDocument();

    resolveSignup!();
    await waitFor(() => {
      expect(mockSignup).toHaveBeenCalled();
    });
  });

  it('should have a link to the login page', () => {
    renderWithRouter(<SignUp />);

    const loginLink = screen.getByRole('link', { name: /log in/i });
    expect(loginLink).toBeInTheDocument();
    expect(loginLink).toHaveAttribute('href', '/login');
  });

  it('should have links to terms and privacy policy', () => {
    renderWithRouter(<SignUp />);

    const termsLink = screen.getByRole('link', { name: /terms of service/i });
    const privacyLink = screen.getByRole('link', { name: /privacy policy/i });

    expect(termsLink).toBeInTheDocument();
    expect(termsLink).toHaveAttribute('href', '/terms');
    expect(privacyLink).toBeInTheDocument();
    expect(privacyLink).toHaveAttribute('href', '/privacy');
  });

  it('should disable form inputs while loading', async () => {
    const user = userEvent.setup();
    let resolveSignup: (value: void) => void;
    const signupPromise = new Promise<void>((resolve) => {
      resolveSignup = resolve;
    });
    mockSignup.mockReturnValueOnce(signupPromise);

    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const termsCheckbox = screen.getByRole('checkbox');

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');
    await user.click(termsCheckbox);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(firstNameInput).toBeDisabled();
    expect(lastNameInput).toBeDisabled();
    expect(emailInput).toBeDisabled();
    expect(passwordInput).toBeDisabled();
    expect(confirmPasswordInput).toBeDisabled();
    expect(submitButton).toBeDisabled();

    resolveSignup!();
    await waitFor(() => {
      expect(mockSignup).toHaveBeenCalled();
    });
  });

  it('should show "Sign up with different email" button on success screen', async () => {
    const user = userEvent.setup();
    mockSignup.mockResolvedValueOnce(undefined);

    renderWithRouter(<SignUp />);

    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const termsCheckbox = screen.getByRole('checkbox');

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'Password123!');
    await user.type(confirmPasswordInput, 'Password123!');
    await user.click(termsCheckbox);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /check your email/i })).toBeInTheDocument();
    });

    const differentEmailButton = screen.getByRole('button', { name: /sign up with different email/i });
    expect(differentEmailButton).toBeInTheDocument();
  });
});
