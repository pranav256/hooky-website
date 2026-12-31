export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://pivocut.vercel.app";

export const REPO_URL = "https://github.com/pranav256/Pivocut";
export const ANDROID_REPO = "https://github.com/pranav256/pivocut-android";
export const ANDROID_VERSION = "1.0.0";
export const ANDROID_RELEASE = `${ANDROID_REPO}/releases/tag/v${ANDROID_VERSION}`;
export const ANDROID_APK = `${ANDROID_REPO}/releases/download/v${ANDROID_VERSION}/Hooky-${ANDROID_VERSION}.apk`;

export const CLONE_COMMAND = "git clone https://github.com/pranav256/Pivocut.git";

export const INSTALL_COMMANDS = {
  unix: `${CLONE_COMMAND}\ncd Pivocut\n./main.sh doctor`,
  windows: `${CLONE_COMMAND}\ncd Pivocut\nSet-ExecutionPolicy -Scope Process Bypass\n.\\main.ps1 doctor`,
};
