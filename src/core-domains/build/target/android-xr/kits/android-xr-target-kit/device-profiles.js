// Build declarations only. Runtime and hardware qualification remain separate evidence.
const common={target:"android-xr",architecture:"arm64-v8a",requiredCapabilities:["openxr","vulkan-enable2","android-keystore","android-packageinstaller"],optionalCapabilities:{"hand-tracking":"controller-input"}};
export const androidXrDeviceProfiles=[
 ...[["quest-2","Quest 2","quest2"],["quest-pro","Quest Pro","questpro"],["quest-3","Quest 3","quest3"],["quest-3s","Quest 3S","quest3s"]].map(([id,model,manifest])=>({...common,id,deviceModels:[model],packaging:{format:"apk",minSdk:29,supportedDevices:[manifest]}})),
 {...common,id:"steam-frame-android",deviceModels:[],packaging:{format:"apk",minSdk:29,supportedDevices:[]}}
];
// Steam Frame model identifiers must be observed before enabling automatic installation.
export const linuxArm64DeviceProfiles=[{id:"steam-frame-linux",target:"linux-arm64",architecture:"aarch64",requiredCapabilities:["openxr","vulkan-enable2","linux-platform-services"],optionalCapabilities:{"hand-tracking":"controller-input"},deviceModels:[],packaging:{format:"flatpak"}}];
