export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9n-finland","engineRevision":"07cf640662f5744cd12140cccf6c1a261c00432b","sharedMemoryPages":19,"wasmSha256":{"serial":"d50fee446f325f978eb84e506a22e64ec514d9c9c2b6f9d618c2d97d0c9a2528","shared":"2ea7be675d8c8a6e19d4af6b35a85fa93f608b7d23a914d7dd85a77c4527d746"}};
export const RD_R9H_SERIAL_SHA256 = "d50fee446f325f978eb84e506a22e64ec514d9c9c2b6f9d618c2d97d0c9a2528";
export const RD_R9H_SHARED_SHA256 = "2ea7be675d8c8a6e19d4af6b35a85fa93f608b7d23a914d7dd85a77c4527d746";
export const WEB_APP_VERSION = '0.2.15';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
