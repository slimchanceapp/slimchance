package com.toxicminds.recompos;

import android.content.Intent;
import android.content.pm.PackageManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

/**
 * Which watch companion apps are on this phone (OHealth, Samsung Health,
 * Garmin Connect...), and opening one, so the Health Connect setup can name the
 * app the watch uses and take the person straight to its sharing switch
 * (build 26, Pact m45). Android 11+ shows only the packages listed in the
 * manifest's <queries>; nothing is read beyond "installed or not", and nothing
 * leaves the phone.
 */
@CapacitorPlugin(name = "WatchApps")
public class WatchAppsPlugin extends Plugin {

    @PluginMethod
    public void installed(PluginCall call) {
        JSArray asked = call.getArray("packages", new JSArray());
        JSArray found = new JSArray();
        PackageManager pm = getContext().getPackageManager();
        try {
            for (int i = 0; i < asked.length(); i++) {
                String pkg = asked.getString(i);
                try {
                    pm.getPackageInfo(pkg, 0);
                    found.put(pkg);
                } catch (PackageManager.NameNotFoundException notInstalled) {
                    // not on this phone
                }
            }
        } catch (JSONException e) {
            call.reject("packages must be a list of names");
            return;
        }
        JSObject result = new JSObject();
        result.put("packages", found);
        call.resolve(result);
    }

    @PluginMethod
    public void open(PluginCall call) {
        String pkg = call.getString("package", "");
        Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (launch == null) {
            call.reject("not installed");
            return;
        }
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(launch);
        call.resolve();
    }
}
