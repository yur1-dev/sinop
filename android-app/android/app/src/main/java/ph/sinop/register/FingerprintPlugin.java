package ph.sinop.register;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Keeps one secret on the phone, encrypted with a key that Android only releases after a fingerprint.
 * The web app uses it to unlock the owner's back office without typing the PIN.
 */
@CapacitorPlugin(name = "SinopFingerprint")
public class FingerprintPlugin extends Plugin {

    private static final String KEY = "sinop_owner_key";
    private static final String PREFS = "sinop_fingerprint";
    private static final String TRANSFORM = "AES/GCM/NoPadding";

    private interface Done {
        void run(Cipher cipher) throws Exception;
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void status(PluginCall call) {
        int can = BiometricManager.from(getContext()).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG);
        JSObject out = new JSObject();
        out.put("available", can == BiometricManager.BIOMETRIC_SUCCESS);
        out.put("saved", prefs().contains("data"));
        call.resolve(out);
    }

    @PluginMethod
    public void save(PluginCall call) {
        final String secret = call.getString("secret", "");
        if (secret == null || secret.isEmpty()) {
            call.reject("Nothing to save");
            return;
        }
        try {
            forget();
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setUserAuthenticationRequired(true)
                    .build());
            Cipher cipher = Cipher.getInstance(TRANSFORM);
            cipher.init(Cipher.ENCRYPT_MODE, generator.generateKey());
            prompt(call, "Turn on fingerprint", cipher, unlocked -> {
                byte[] data = unlocked.doFinal(secret.getBytes(StandardCharsets.UTF_8));
                prefs().edit()
                        .putString("data", Base64.encodeToString(data, Base64.NO_WRAP))
                        .putString("iv", Base64.encodeToString(unlocked.getIV(), Base64.NO_WRAP))
                        .apply();
                call.resolve();
            });
        } catch (Exception e) {
            call.reject("Couldn't set up the fingerprint on this phone");
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            SecretKey key = (SecretKey) store.getKey(KEY, null);
            String data = prefs().getString("data", null);
            String iv = prefs().getString("iv", null);
            if (key == null || data == null || iv == null) {
                call.reject("Fingerprint is not set up");
                return;
            }
            Cipher cipher = Cipher.getInstance(TRANSFORM);
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
            prompt(call, "Open your back office", cipher, unlocked -> {
                byte[] plain = unlocked.doFinal(Base64.decode(data, Base64.NO_WRAP));
                JSObject out = new JSObject();
                out.put("secret", new String(plain, StandardCharsets.UTF_8));
                call.resolve(out);
            });
        } catch (Exception e) {
            // A newly added fingerprint invalidates the key on purpose: set it up again.
            forget();
            call.reject("Fingerprints on this phone changed. Turn it on again in Settings.");
        }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        forget();
        call.resolve();
    }

    private void forget() {
        prefs().edit().clear().apply();
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            store.deleteEntry(KEY);
        } catch (Exception ignored) {
            // nothing to delete
        }
    }

    private void prompt(PluginCall call, String title, Cipher cipher, Done done) {
        getActivity().runOnUiThread(() -> {
            BiometricPrompt prompt = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            try {
                                done.run(result.getCryptoObject().getCipher());
                            } catch (Exception e) {
                                call.reject("Fingerprint didn't work. Use your PIN.");
                            }
                        }

                        @Override
                        public void onAuthenticationError(int code, @NonNull CharSequence message) {
                            call.reject(message.toString());
                        }
                    });
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setNegativeButtonText("Use PIN")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                    .build();
            prompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
        });
    }
}
