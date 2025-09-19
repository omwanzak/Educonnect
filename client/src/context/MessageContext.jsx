import React, { createContext, useState, useContext } from 'react';

const MessageContext = createContext();

export function useMessage() {
  return useContext(MessageContext);
}

export function MessageProvider({ children }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [initialTarget, setInitialTarget] = useState(null);

  const openMessageModal = (target = null) => {
    setInitialTarget(target);
    setIsModalOpen(true);
  };

  const closeMessageModal = () => {
    setIsModalOpen(false);
    setInitialTarget(null);
  };

  const value = {
    isModalOpen,
    initialTarget,
    openMessageModal,
    closeMessageModal,
  };

  return (
    <MessageContext.Provider value={value}>
      {children}
    </MessageContext.Provider>
  );
}
