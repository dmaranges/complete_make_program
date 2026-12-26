const LoginPage = ({ language, labels }) => {
  return (
    <div lang={language} className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-3xl font-bold text-slate-900 mb-6 text-center">
          {labels.title}
        </h1>
        <p className="text-slate-600 text-center mb-8">
          {labels.help}
        </p>
        <button className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition">
          {labels.google}
        </button>
      </div>
    </div>
  );
};

export default LoginPage;
