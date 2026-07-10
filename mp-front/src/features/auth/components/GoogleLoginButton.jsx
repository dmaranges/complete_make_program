const GoogleLoginButton = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      className="w-full px-4 py-3 bg-white border-2 border-blue-600 text-blue-600 font-semibold rounded-md hover:bg-blue-50 transition flex items-center justify-center gap-2"
    >
      <span className="text-lg">🔐</span>
      Sign in with Google
    </button>
  );
};

export default GoogleLoginButton;
