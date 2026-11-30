import { forwardRef } from 'react';

export const Label = ({ htmlFor, children, ...props }) => (
  <label htmlFor={htmlFor} className="text-sm font-medium text-gray-700">
    {children}
  </label>
);

export const InputField = forwardRef(
  ({ className = 'input-field', ...props }, ref) => (
    <input ref={ref} className={className} {...props} />
  )
);

export const BtnPrimary = forwardRef(
  ({ className = '', children, ...props }, ref) => (
    <button
      ref={ref}
      className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary-600 text-primary-100 py-2 px-4 hover:bg-primary-700 disabled:opacity-50 disabled:pointer-events-none"
      {...props}
    >
      {children}
    </button>
  )
);

export const BtnSecondary = forwardRef(
  ({ className = '', children, ...props }, ref) => (
    <button
      ref={ref}
      className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-white text-gray-700 border border-gray-300 py-2 px-4 hover:bg-gray-100 disabled:opacity-50 disabled:pointer-events-none"
      {...props}
    >
      {children}
    </button>
  )
);
