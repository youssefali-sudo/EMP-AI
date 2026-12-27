import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { LocalNotifications } from "@capacitor/local-notifications";

const UPDATE_CHANNEL = "emp-updates";

async function getInfo() {
  return App.getInfo();
}

async function exitApp() {
  return App.exitApp();
}

async function notifyUpdate({ version, notes, apkUrl }) {
  try {
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== "granted") {
      permission = await LocalNotifications.requestPermissions();
    }
    if (permission.display !== "granted") return false;

    try {
      await LocalNotifications.createChannel({
        id: UPDATE_CHANNEL,
        name: "تحديثات EMP AI",
        description: "إشعارات الإصدارات الجديدة من التطبيق",
        importance: 5,
        visibility: 1
      });
    } catch (_) {}

    const id = Math.floor(Date.now() % 2000000000);
    await LocalNotifications.schedule({
      notifications: [{
        id,
        title: "تحديث جديد من EMP AI",
        body: `الإصدار ${version} متاح الآن. ${notes}`.slice(0, 240),
        channelId: UPDATE_CHANNEL,
        schedule: { at: new Date(Date.now() + 1200) },
        extra: { apkUrl, version }
      }]
    });
    localStorage.setItem("emp-ai-pending-update-url", apkUrl);
    return true;
  } catch (error) {
    console.warn("Could not schedule update notification", error);
    return false;
  }
}

LocalNotifications.addListener("localNotificationActionPerformed", async (event) => {
  const url = event.notification?.extra?.apkUrl ||
    localStorage.getItem("emp-ai-pending-update-url");
  if (url) {
    try { await Browser.open({ url }); }
    catch (_) { window.open(url, "_blank"); }
  }
});

window.EMP_NATIVE = { getInfo, notifyUpdate, exitApp };

App.addListener("backButton", () => {
  window.dispatchEvent(new Event("emp-ai-native-back"));
});

App.addListener("appStateChange", ({ isActive }) => {
  if (isActive) window.dispatchEvent(new Event("emp-ai-app-resumed"));
});
