import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { MessageProvider } from './context/MessageContext';
import Layout from './layouts/Layout';
import DashboardPage from './pages/DashboardPage';
import ParentsPage from './pages/ParentsPage';
import ClassesPage from './pages/ClassesPage';
import TemplatesPage from './pages/TemplatesPage';
import MessagesPage from './pages/MessagesPage';
import EnhancedUSSDSimulator from './components/EnhancedUSSDSimulator';

export default function App() {
  return (
    <MessageProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="parents" element={<ParentsPage />} />
          <Route path="classes" element={<ClassesPage />} />
          <Route path="templates" element={<TemplatesPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="ussd" element={<EnhancedUSSDSimulator />} />
        </Route>
      </Routes>
    </MessageProvider>
  );
}
