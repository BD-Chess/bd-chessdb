export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9k-finland","engineRevision":"4a00e672737b053b890c204f0d6c58cbb62a3fa8","sharedMemoryPages":19,"wasmSha256":{"serial":"abb7eddec27f05209d2f6eb93558fb0b9ce2b4003f53959654a4177001f05660","shared":"0ba96cd935f284fbdc5eb7f3ae63d5232803616b181d7eee00af57e2037f00f5"}};
export const WEB_APP_VERSION = '0.2.12';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
