export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9j-finland","engineRevision":"841d0cfe6d3140a06696738a718f4a7e8e8f800d","sharedMemoryPages":19,"wasmSha256":{"serial":"af9b6e708e5f2b064f8f6f3577c8974ae27671d75d8e1b061a5818dfe94b88e4","shared":"884627e76e45b68e42ca1a9e03c6293a0339f9acadf7f31bea5a3fa1ce1873d2"}};
export const WEB_APP_VERSION = '0.2.11';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
