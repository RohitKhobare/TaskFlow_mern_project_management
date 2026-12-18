import { createContext } from 'react';

// Kept in a separate module so the provider file exports only components
// (which keeps React Fast Refresh happy during development).
const ToastContext = createContext(null);

export default ToastContext;
