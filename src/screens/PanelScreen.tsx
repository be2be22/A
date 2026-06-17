import React, { useState } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
} from 'react-native';
import { useStore } from '../store';

export default function PanelScreen() {
  const settings = useStore((state) => state.settings);
  const updateSettings = useStore((state) => state.updateSettings);
  const logout = useStore((state) => state.logout);
  const [loading, setLoading] = useState(false);

  const handleToggle = async (key: string, value: boolean) => {
    try {
      setLoading(true);
      await updateSettings({ [key]: value });
    } catch (error) {
      Alert.alert('Error', 'Failed to update setting');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  if (!settings) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>⚙️ Settings</Text>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* DNS Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔍 DNS</Text>

          <View style={styles.settingRow}>
            <View>
              <Text style={styles.label}>Local DNS</Text>
              <TextInput
                style={styles.input}
                value={settings.localDNS}
                editable={false}
                placeholderTextColor="#999"
              />
            </View>
          </View>

          <View style={styles.settingRow}>
            <View>
              <Text style={styles.label}>Remote DNS</Text>
              <TextInput
                style={styles.input}
                value={settings.remoteDNS}
                editable={false}
                placeholderTextColor="#999"
              />
            </View>
          </View>
        </View>

        {/* Network Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🌐 Network</Text>

          <View style={styles.settingRow}>
            <Text style={styles.label}>Enable IPv6</Text>
            <Switch
              value={settings.enableIPv6}
              onValueChange={(value) =>
                handleToggle('enableIPv6', value)
              }
              disabled={loading}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.label}>Fake DNS</Text>
            <Switch
              value={settings.fakeDNS}
              onValueChange={(value) => handleToggle('fakeDNS', value)}
              disabled={loading}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.label}>Allow LAN Connection</Text>
            <Switch
              value={settings.allowLANConnection}
              onValueChange={(value) =>
                handleToggle('allowLANConnection', value)
              }
              disabled={loading}
            />
          </View>
        </View>

        {/* Proxy Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📡 Proxy</Text>

          <View style={styles.settingRow}>
            <Text style={styles.label}>VL Configs</Text>
            <Switch
              value={settings.VLConfigs}
              onValueChange={(value) =>
                handleToggle('VLConfigs', value)
              }
              disabled={loading}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.label}>TR Configs</Text>
            <Switch
              value={settings.TRConfigs}
              onValueChange={(value) =>
                handleToggle('TRConfigs', value)
              }
              disabled={loading}
            />
          </View>
        </View>

        {/* Ports */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔗 Ports</Text>
          <TextInput
            style={styles.input}
            value={settings.ports?.join(', ') || ''}
            editable={false}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.footer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#007AFF',
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  logoutText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  label: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    marginTop: 8,
    backgroundColor: '#f9f9f9',
  },
  footer: {
    height: 40,
  },
});
