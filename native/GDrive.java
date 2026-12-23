package __PKG__;

import android.accounts.Account;
import android.app.Activity;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import java.util.Arrays;

/** Gmail login. Sirf apni app ke chhupe folder (drive.appdata) ki ijazat, baqi Drive ki nahi. */
@CapacitorPlugin(name = "GDrive")
public class GDrive extends Plugin {

    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private PluginCall waiting;

    @Override
    public void load() {
        launcher = bridge.registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), (result) -> {
            PluginCall call = waiting;
            waiting = null;
            if (call == null) return;
            if (result.getResultCode() != Activity.RESULT_OK && result.getData() == null) {
                call.reject("cancel", "cancel");
                return;
            }
            try {
                done(call, Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(result.getData()));
            } catch (ApiException e) {
                call.reject(String.valueOf(e.getMessage()), String.valueOf(e.getStatusCode()));
            }
        });
    }

    private void done(PluginCall call, AuthorizationResult result) {
        if (result.getAccessToken() == null) {
            call.reject("token", "token");
            return;
        }
        JSObject out = new JSObject();
        out.put("token", result.getAccessToken());
        call.resolve(out);
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        boolean silent = Boolean.TRUE.equals(call.getBoolean("silent", false));
        String email = call.getString("email", "");
        AuthorizationRequest.Builder request = AuthorizationRequest.builder()
            .setRequestedScopes(Arrays.asList(new Scope("https://www.googleapis.com/auth/drive.appdata"), new Scope("email")));
        if (email != null && !email.isEmpty()) request.setAccount(new Account(email, "com.google"));
        Identity.getAuthorizationClient(getActivity())
            .authorize(request.build())
            .addOnSuccessListener((result) -> {
                if (!result.hasResolution()) {
                    done(call, result);
                } else if (silent || result.getPendingIntent() == null) {
                    call.reject("login", "login");
                } else {
                    if (waiting != null) waiting.reject("cancel", "cancel");
                    waiting = call;
                    launcher.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build());
                }
            })
            .addOnFailureListener((e) -> call.reject(String.valueOf(e.getMessage()), e instanceof ApiException ? String.valueOf(((ApiException) e).getStatusCode()) : "error"));
    }
}
