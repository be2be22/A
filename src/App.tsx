import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { initDB } from './database/db';
import { useStore } from './store';
import Router from './navigation/Router';

export default function App() {
  const initializeApp = useStore((state) => state.initializeApp);

  useEffect(() => {
    const setup = async () => {
      try {
        await initDB();
        await initializeApp();
      } catch (error) {
        console.error('App initialization error:', error);
      }
    };

    setup();
  }, [initializeApp]);

  return (
    <View style={styles.container}>
      <Router />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
