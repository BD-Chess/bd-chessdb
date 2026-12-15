export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9n-finland","engineRevision":"07cf640662f5744cd12140cccf6c1a261c00432b","sharedMemoryPages":19,"wasmSha256":{"serial":"64a687665f799cc998e150ba48cb5e4ae4d3588fddf7036c2b6f596f2936b4af","shared":"63b59c66fc89d614c717175487fc2844795df183058103763dd9e25582914207"}};
export const RD_R9H_SERIAL_SHA256 = "64a687665f799cc998e150ba48cb5e4ae4d3588fddf7036c2b6f596f2936b4af";
export const RD_R9H_SHARED_SHA256 = "63b59c66fc89d614c717175487fc2844795df183058103763dd9e25582914207";
export const WEB_APP_VERSION = '0.2.15';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
