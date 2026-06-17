import React from 'react';
import { useStore } from '../store';
import LoginScreen from '../screens/LoginScreen';
import PanelScreen from '../screens/PanelScreen';

export default function Router() {
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const jwtToken = useStore((state) => state.jwtToken);

  if (!isAuthenticated || !jwtToken) {
    return <LoginScreen />;
  }

  return <PanelScreen />;
}
