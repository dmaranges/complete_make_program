import { useFormStatus } from "react-dom";

const Button = ({
  type = "button",
  variant = "primary",
  onClick,
  disabled = false,
  className = "",
  children,
  ...props
}) => {
  const variantStyles = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "bg-slate-200 text-slate-900 hover:bg-slate-300",
    danger: "bg-red-600 text-white hover:bg-red-700",
  };

  return (
    <button
      {...props}
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-11 rounded-md px-4 py-2 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
        variantStyles[variant]
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${className}`}
    >
      {children}
    </button>
  );
};

/**
 * Submits the nearest React form action and reflects its pending state.
 * @param {object} props - Button content and optional variant or disabled state.
 * @returns {import("react").ReactElement}
 */
export const SubmitButton = ({ disabled, ...props }) => {
  const { pending } = useFormStatus();
  return <Button {...props} type="submit" disabled={pending || disabled} />;
};

export default Button;
