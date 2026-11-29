export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9i-finland","engineRevision":"f27e408c0bac74b8d43684058767101118d618ed","sharedMemoryPages":19,"wasmSha256":{"serial":"a292b9d52f3257dc8df4b1d0799a062ea4009489815089c7920da77d63190b98","shared":"c1df9765bca448f0e3f22df06ff310750464d0141a0d0ee03c4bc454793dcf89"}};
export const WEB_APP_VERSION = '0.2.10';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
