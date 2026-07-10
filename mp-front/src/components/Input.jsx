const Input = ({
  type = "text",
  placeholder = "",
  value = "",
  onChange,
  error = null,
  disabled = false,
  className = "",
  ...props
}) => {
  return (
    <div className="w-full">
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-600 outline-none transition ${
          error
            ? "border-red-500 focus:ring-red-600"
            : "border-slate-300 focus:border-blue-600"
        } ${disabled ? "bg-gray-100 cursor-not-allowed" : ""} ${className}`}
        {...props}
      />
      {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
    </div>
  );
};

export default Input;