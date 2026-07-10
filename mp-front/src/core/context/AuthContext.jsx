import { createContext, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Mock user data for testing
  const [user, setUser] = useState({
    id: "user-123",
    email: "educator@example.com",
    fullName: "John Doe",
    role: "EDUCATOR",
    status: "APPROVED", // Can be: PENDING_APPROVAL, APPROVED
    scoutGroupNumber: 42,
    avatar: "https://api.example.com/avatars/user-123.jpg",
  });

  const [token, setToken] = useState("mock-jwt-token-123");

  const logout = () => {
    setUser(null);
    setToken(null);
  };

  const updateUser = (updatedUser) => {
    setUser({ ...user, ...updatedUser });
  };

  return (
    <AuthContext.Provider
      value={{ user, token, setUser, setToken, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;