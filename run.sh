#!/bin/bash
P=pk.zahi.keymaker; O=out-$1; mkdir -p $O
adb install -r km.apk > $O/install.txt 2>&1
adb logcat -c; adb shell am start -W -n $P/$P.MainActivity > $O/start.txt 2>&1
sleep 25; adb exec-out screencap -p > $O/1.png
adb shell pidof $P > $O/pid.txt; adb shell dumpsys webviewupdate | head -20 > $O/webview.txt
adb shell uiautomator dump /sdcard/u.xml; adb pull /sdcard/u.xml $O/ui.xml
adb logcat -d | grep -iE "AndroidRuntime|Capacitor|chromium|FATAL|keymaker" | tail -150 > $O/log.txt
exit 0
