export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9l-finland","engineRevision":"fe7728a4e19fe6059c225a7a7878b974c23222c7","sharedMemoryPages":19,"wasmSha256":{"serial":"1da1971c217f3395bec99a987a5a27500355d245cd82f6b3b082d83520cefebd","shared":"e5ffa3b9a38540eb4151db13bad7fa56ed26bfd84d71408b9c478160aed88423"}};
export const WEB_APP_VERSION = '0.2.13';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
