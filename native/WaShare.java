package __PKG__;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

/** Receipt ki tasveer seedha customer ki WhatsApp chat mein kholta hai. */
@CapacitorPlugin(name = "WaShare")
public class WaShare extends Plugin {

    private static final String[] APPS = { "com.whatsapp", "com.whatsapp.w4b" };

    @PluginMethod
    public void installed(PluginCall call) {
        JSArray list = new JSArray();
        PackageManager pm = getContext().getPackageManager();
        for (String app : APPS) {
            if (pm.getLaunchIntentForPackage(app) != null) list.put(app);
        }
        JSObject result = new JSObject();
        result.put("apps", list);
        call.resolve(result);
    }

    @PluginMethod
    public void send(PluginCall call) {
        String app = call.getString("app", APPS[0]);
        String phone = call.getString("phone", "");
        String path = Uri.parse(call.getString("uri", "")).getPath();
        if (path == null) {
            call.reject("file");
            return;
        }
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", new File(path));
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType(call.getString("mime", "image/png"));
        intent.putExtra(Intent.EXTRA_STREAM, uri);
        if (phone != null && !phone.isEmpty()) intent.putExtra("jid", phone + "@s.whatsapp.net");
        intent.setPackage(app);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("whatsapp");
        }
    }
}
