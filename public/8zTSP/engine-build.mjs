export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9h-preview","engineRevision":"c79c4fee8768579b20af121c5a57f61a2855182c","sharedMemoryPages":19,"wasmSha256":{"serial":"3a16a8a6e1ee9e3fa7c63feaa63d8e2ba6eb5ca0954d214dc51acbe764a6acfb","shared":"192591222dee4118a2a56be65741395f2f8e86de37118ee0f73da61e84b0fed5"}};
export const WEB_APP_VERSION = '0.2.5';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
