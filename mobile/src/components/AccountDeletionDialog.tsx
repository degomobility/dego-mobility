import React, { useEffect, useState } from "react";
import {
  Modal,
  StyleSheet,
} from "react-native";
import {
  AppActivityIndicator as ActivityIndicator,
  AppText as Text,
  AppTextInput as TextInput,
  AppTouchableOpacity as TouchableOpacity,
  AppView as View,
} from "./ThemedNative";
import {
  confirmAccountDeletion,
  requestAccountDeletion,
} from "../api";

export function AccountDeletionDialog({
  visible,
  email,
  onClose,
  onDeleted,
}: {
  visible: boolean;
  email: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (visible) {
      setCodeSent(false);
      setCode("");
      setError("");
      setNotice("");
    }
  }, [visible]);

  async function sendCode() {
    setError("");
    setLoading(true);
    try {
      await requestAccountDeletion(email);
      setCodeSent(true);
      setNotice(`If this account is eligible, a confirmation code was sent to ${email}.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send a confirmation code.");
    } finally {
      setLoading(false);
    }
  }

  async function deleteAccount() {
    setError("");
    setLoading(true);
    try {
      await confirmAccountDeletion(email, code);
      onDeleted();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete the account.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>ACCOUNT PRIVACY</Text>
          <Text style={styles.title}>Delete your DEGO account?</Text>
          <Text style={styles.description}>
            This will deactivate your account and remove identifying profile,
            location, and uploaded identity data. Financial and trip records
            required for legal or safety reasons may be retained in anonymized
            form. Active rides or bookings must be completed or cancelled first.
          </Text>
          {!!notice && <Text style={styles.notice}>{notice}</Text>}
          {!!error && <Text style={styles.error}>{error}</Text>}
          {codeSent && (
            <TextInput
              style={styles.input}
              value={code}
              onChangeText={setCode}
              placeholder="6-digit email code"
              placeholderTextColor="#819097"
              keyboardType="number-pad"
              maxLength={6}
              accessibilityLabel="6-digit account deletion code"
            />
          )}
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={codeSent ? deleteAccount : sendCode}
            disabled={loading || (codeSent && code.length !== 6)}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.deleteButtonText}>
                {codeSent ? "Confirm account deletion" : "Email me a confirmation code"}
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={onClose} disabled={loading}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 22,
    backgroundColor: "rgba(0,0,0,0.72)",
  },
  card: {
    backgroundColor: "#161f24",
    borderColor: "#34434a",
    borderWidth: 1,
    borderRadius: 18,
    padding: 22,
  },
  eyebrow: {
    color: "#ff8992",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  title: {
    color: "#f4f8f9",
    fontSize: 22,
    fontWeight: "900",
    marginTop: 8,
  },
  description: {
    color: "#a9b9be",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
    marginBottom: 14,
  },
  notice: { color: "#39e6b0", fontSize: 12, lineHeight: 17, marginBottom: 10 },
  error: { color: "#ff8992", fontSize: 12, lineHeight: 17, marginBottom: 10 },
  input: {
    backgroundColor: "#252f35",
    borderColor: "#3a494f",
    borderWidth: 1,
    borderRadius: 10,
    color: "#f4f8f9",
    height: 48,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  deleteButton: {
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: "#bb3948",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  deleteButtonText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  cancelButton: { alignItems: "center", paddingVertical: 13 },
  cancelText: { color: "#bac7cb", fontSize: 13, fontWeight: "700" },
});
