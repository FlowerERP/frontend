'use client';

import { createContext, useContext, useState } from 'react';
import { Role } from '../lib/types';
import { MOCK_USER } from '../lib/constants';

interface UserContextType {
  role: Role;
  setRole: (role: Role) => void;
}

const UserContext = createContext<UserContextType>({
  role: 'owner',
  setRole: () => {},
});

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [role, setRole] = useState<Role>(MOCK_USER.role);

  return (
    <UserContext.Provider value={{ role, setRole }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);