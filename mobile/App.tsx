import React, { useCallback, useEffect, useState } from "react";
import {
  StyleSheet,
  StatusBar,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { AccountDeletionDialog } from "./src/components/AccountDeletionDialog";
import { PreferencesDialog } from "./src/components/PreferencesDialog";
import {
  AppText as Text,
  AppTouchableOpacity as TouchableOpacity,
  AppView as View,
} from "./src/components/ThemedNative";
import { CustomerHomeScreen } from "./src/screens/CustomerHomeScreen";
import { DriverHomeScreen } from "./src/screens/DriverHomeScreen";
import { AuthScreen } from "./src/screens/AuthScreen";
import { DriverOnboardingScreen } from "./src/screens/DriverOnboardingScreen";
import { AuthUser, DriverOnboarding, getDriverOnboarding, logout, restoreSession } from "./src/api";
import { PreferencesProvider, usePreferences } from "./src/preferences";

export default function App() {
  return (
    <SafeAreaProvider>
      <PreferencesProvider>
        <AppContent />
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const { theme, ready } = usePreferences();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountDeletionVisible, setAccountDeletionVisible] = useState(false);
  const [preferencesVisible, setPreferencesVisible] = useState(false);

  useEffect(() => {
    restoreSession().then((session) => {
      setUser(session);
      setLoading(false);
    });
  }, []);

  if (loading || !ready)
    return (
      <View style={styles.loading}>
        <Text style={styles.modeLabel}>2GO</Text>
      </View>
    );
  if (!user) {
    return (
      <>
        <AuthScreen
          onAuthenticated={setUser}
          onOpenPreferences={() => setPreferencesVisible(true)}
        />
        <PreferencesDialog
          visible={preferencesVisible}
          onClose={() => setPreferencesVisible(false)}
        />
      </>
    );
  }
  if (user.role !== "CUSTOMER" && user.role !== "DRIVER")
    return (
      <>
        <View style={styles.loading}>
          <Text style={styles.modeLabel}>MOBILE ACCESS</Text>
          <Text style={styles.accessText}>
            This account is for Operations. Use the Operations console.
          </Text>
          <TouchableOpacity
            style={styles.signOut}
            accessibilityRole="button"
            accessibilityLabel="App preferences"
            onPress={() => setPreferencesVisible(true)}
          >
            <Text style={styles.signOutText}>App preferences</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.signOut}
            onPress={() => logout().then(() => setUser(null))}
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
        <PreferencesDialog
          visible={preferencesVisible}
          onClose={() => setPreferencesVisible(false)}
        />
      </>
    );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme === "dark" ? "#0e1519" : "#f4f7f8" },
      ]}
    >
      <StatusBar barStyle={theme === "dark" ? "light-content" : "dark-content"} />
      <AccountDeletionDialog
        visible={accountDeletionVisible}
        email={user.email}
        onClose={() => setAccountDeletionVisible(false)}
        onDeleted={() => {
          setAccountDeletionVisible(false);
          setUser(null);
        }}
      />

      {user.role === "DRIVER" && <View style={styles.sessionBar}>
        <Text style={styles.sessionName}>2Go</Text>
        <Text style={styles.sessionRole}>DRIVER PARTNER</Text>
        <TouchableOpacity
          style={{ marginLeft: "auto", padding: 12 }}
          accessibilityLabel="Delete account"
          onPress={() => setAccountDeletionVisible(true)}
        >
          <Text style={styles.deleteAccountText}>Delete account</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ padding: 12 }}
          accessibilityRole="button"
          accessibilityLabel="App preferences"
          onPress={() => setPreferencesVisible(true)}
        >
          <Text style={styles.sessionLogout}>Aa</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ padding: 12 }} accessibilityLabel="Sign out" onPress={() => logout().then(() => setUser(null))}>
          <Text style={styles.sessionLogout}>Sign out</Text>
        </TouchableOpacity>
      </View>}

      <View style={styles.content}>
        {user.role === "CUSTOMER" ? (
          <CustomerHomeScreen
            user={user}
            onUserUpdated={(updates) => setUser((current) => current ? { ...current, ...updates } : current)}
            onSignOut={() => logout().then(() => setUser(null))}
            onDeleteAccount={() => setAccountDeletionVisible(true)}
            onOpenPreferences={() => setPreferencesVisible(true)}
          />
        ) : (
          <DriverPortal user={user} />
        )}
      </View>
      <PreferencesDialog
        visible={preferencesVisible}
        onClose={() => setPreferencesVisible(false)}
      />
    </SafeAreaView>
  );
}

function DriverPortal({ user }: { user: AuthUser }) {
  const [application, setApplication] = useState<DriverOnboarding | null>(null);
  const [loading, setLoading] = useState(true);
  const updateApplication = useCallback((value: DriverOnboarding) => {
    setApplication(value);
    setLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    getDriverOnboarding()
      .then((value) => {
        if (mounted) setApplication(value);
      })
      .catch(() => {
        if (mounted) setApplication(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user.id]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <Text style={styles.modeLabel}>2GO DRIVER</Text>
      </View>
    );
  }

  if (
    application?.verificationStatus === "VERIFIED" &&
    application.onboardingStatus === "COMPLETED"
  ) {
    return <DriverHomeScreen userId={user.id} userName={user.name} />;
  }

  return (
    <DriverOnboardingScreen
      user={user}
      onApplicationChanged={updateApplication}
    />
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0e1519",
  },
  sessionBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0e1519",
    marginHorizontal: 0,
    marginTop: 0,
    borderRadius: 0,
    padding: 8,
    borderBottomWidth: 1,
    borderColor: "#242c31",
  },
  sessionName: {
    paddingLeft: 10,
    color: "#f8fafc",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 1,
  },
  sessionRole: {
    color: "#a9b9be",
    fontSize: 12,
    fontWeight: "800",
    marginLeft: 3,
  },
  sessionLogout: {
    color: "#a9b9be",
    fontSize: 12,
    fontWeight: "800",
    marginLeft: "auto",
  },
  deleteAccountText: {
    color: "#ff8992",
    fontSize: 11,
    fontWeight: "800",
  },
  loading: {
    flex: 1,
    backgroundColor: "#0e1519",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  modeLabel: {
    color: "#00d4ed",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 2,
  },
  accessText: {
    color: "#8796ab",
    fontSize: 14,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 21,
  },
  signOut: {
    backgroundColor: "#00d4ed",
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 11,
    marginTop: 20,
  },
  signOutText: {
    color: "#fff",
    fontWeight: "900",
  },
  content: {
    flex: 1,
  },
});
